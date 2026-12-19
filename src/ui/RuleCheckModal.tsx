import * as React from "preact/compat";
import { createRoot } from "preact/compat/client";
import { App, FuzzySuggestModal, getLanguage, Modal, normalizePath, Notice, TFile } from "obsidian";
import type { Schema } from "onto-ts";
import {
  checkRules,
  conceptLabel,
  loadRuleBook,
  ruleForm,
  subjectConcepts,
  type Answer,
  type Judgement,
  type RuleAnswers,
  type RuleField,
  type RuleForm,
} from "../core/rule-check";

const label = (en: string, ja: string) => getLanguage().startsWith("ja") ? ja : en;

/** Recognize OKF notes and standalone JSON-LD without reading every file in the vault. */
export function findOntologyDocuments(app: App): TFile[] {
  return app.vault.getFiles()
    .filter(file => /\.jsonld$/i.test(file.name) || /(?:^|\.)ontology\.(?:md|json)$/i.test(file.name)
      || (file.extension === "md" && app.metadataCache.getFileCache(file)?.frontmatter?.type === "Ontology"))
    .sort((a, b) => a.path.localeCompare(b.path));
}

export class OntologyPicker extends FuzzySuggestModal<TFile> {
  constructor(app: App, private files: TFile[], private choose: (file: TFile) => void) {
    super(app);
    this.setPlaceholder(label("Choose an OKF ontology…", "OKF のオントロジーを選択…"));
  }
  getItems() { return this.files; }
  getItemText(file: TFile) { return file.path; }
  onChooseItem(file: TFile) { this.choose(file); }
}

export class RuleCheckModal extends Modal {
  private root?: ReturnType<typeof createRoot>;
  constructor(app: App, private file: TFile, private schema: Schema) { super(app); }

  static async open(app: App, file: TFile): Promise<void> {
    const schema = loadRuleBook(await app.vault.cachedRead(file), getLanguage());
    if (subjectConcepts(schema).length === 0) {
      new Notice(label("This ontology has no rules with supported input fields.", "入力フォームで判定できるルールがありません。"));
      return;
    }
    new RuleCheckModal(app, file, schema).open();
  }

  onOpen() {
    this.setTitle(this.schema.title ?? label("Check rules", "ルールで判定"));
    this.modalEl.addClass("accounting-rule-modal");
    this.root = createRoot(this.contentEl);
    this.root.render(<RuleCheck schema={this.schema} openSource={resource => this.openSource(resource)} />);
  }

  onClose() {
    this.root?.unmount();
    this.root = undefined;
  }

  /** LLM Hub can cite a vault path. OKF resources such as /sources/x.md start at the bundle. */
  private openSource(resource: string) {
    const folder = this.file.parent?.path ?? "";
    const path = !resource.startsWith("/") && this.app.vault.getFileByPath(resource)
      ? resource : normalizePath(`${folder === "/" ? "" : folder}/${resource.replace(/^\/+/, "")}`);
    void this.app.workspace.openLinkText(path, this.file.path, "tab");
  }
}

const STATUS: Record<Judgement["status"], [string, string]> = {
  entailed: ["Applies", "該当"],
  refuted: ["Does not apply", "非該当"],
  unknown: ["Undecided", "未確定"],
};

function fieldKey(field: RuleField) {
  return field.group ? `${field.group}/${field.property}` : field.property;
}

function FieldInput({ field, value, missing, onChange }: {
  field: RuleField;
  value: Answer | undefined;
  missing: boolean;
  onChange: (value: Answer | undefined) => void;
}) {
  const id = `accounting-rule-${fieldKey(field).replace(/\//g, "-")}`;
  const className = missing ? "accounting-rule-missing" : undefined;
  let input: React.ReactNode;
  if (field.type === "boolean") {
    input = (
      <select id={id} className={className} value={value === undefined ? "" : String(value)}
        onChange={e => onChange(e.currentTarget.value === "" ? undefined : e.currentTarget.value === "true")}>
        <option value="">{label("Not answered", "未回答")}</option>
        <option value="true">{label("Yes", "はい")}</option>
        <option value="false">{label("No", "いいえ")}</option>
      </select>
    );
  } else if (field.type === "integer") {
    input = (
      <input id={id} className={className} type="number" step={1} value={value === undefined ? "" : String(value)}
        onChange={e => {
          const text = e.currentTarget.value.trim();
          const n = Number(text);
          onChange(text === "" || !Number.isInteger(n) ? undefined : n);
        }} />
    );
  } else {
    input = (
      <input id={id} className={className} type={field.type === "date" ? "date" : "text"} value={value === undefined ? "" : String(value)}
        onChange={e => onChange(e.currentTarget.value === "" ? undefined : e.currentTarget.value)} />
    );
  }
  return (
    <div className="accounting-form">
      <label htmlFor={id}>{field.label}{missing && <span className="accounting-rule-needed">{label(" (needed)", "（判定に必要）")}</span>}</label>
      {input}
    </div>
  );
}

function RuleCheck({ schema, openSource }: { schema: Schema; openSource: (resource: string) => void }) {
  const lang = getLanguage();
  const subjects = React.useMemo(() => subjectConcepts(schema), [schema]);
  const [concept, setConcept] = React.useState(subjects[0]);
  const form: RuleForm = React.useMemo(() => ruleForm(schema, concept, lang), [schema, concept, lang]);
  const [answers, setAnswers] = React.useState<RuleAnswers>({ values: {}, related: {} });

  const outcome = React.useMemo((): { results: Judgement[] } | { error: string } => {
    try {
      return { results: checkRules(schema, form, answers, lang) };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }, [schema, form, answers, lang]);

  const missing = new Set("results" in outcome ? outcome.results.flatMap(r => r.missing) : []);
  const fieldLabel = new Map(form.fields.map(f => [fieldKey(f), f.label]));

  const setAnswer = (field: RuleField, value: Answer | undefined) => setAnswers(prev => field.group
    ? { ...prev, related: { ...prev.related, [field.group]: { ...prev.related[field.group], [field.property]: value } } }
    : { ...prev, values: { ...prev.values, [field.property]: value } });

  const own = form.fields.filter(f => !f.group);
  return (
    <div className="accounting-rule-check">
      {subjects.length > 1 && (
        <div className="accounting-form">
          <label htmlFor="accounting-rule-subject">{label("What to check", "判定する対象")}</label>
          <select id="accounting-rule-subject" value={concept} onChange={e => { setConcept(e.currentTarget.value); setAnswers({ values: {}, related: {} }); }}>
            {subjects.map(name => <option key={name} value={name}>{conceptLabel(schema, name, lang)}</option>)}
          </select>
        </div>
      )}
      {own.length > 0 && <fieldset className="accounting-rule-fields">
        <legend>{form.conceptLabel}</legend>
        {own.map(field => (
          <FieldInput key={fieldKey(field)} field={field} value={answers.values[field.property]} missing={missing.has(fieldKey(field))}
            onChange={value => setAnswer(field, value)} />
        ))}
      </fieldset>}
      {form.groups.map(group => (
        <fieldset key={group.property} className="accounting-rule-fields">
          <legend>{group.label}{group.conceptLabel && `（${group.conceptLabel}）`}</legend>
          {form.fields.filter(f => f.group === group.property).map(field => (
            <FieldInput key={fieldKey(field)} field={field} value={answers.related[group.property]?.[field.property]}
              missing={missing.has(fieldKey(field))} onChange={value => setAnswer(field, value)} />
          ))}
        </fieldset>
      ))}
      {"error" in outcome
        ? <div className="accounting-error accounting-error-error accounting-rule-error">{outcome.error}</div>
        : (
          <ul className="accounting-rule-results" aria-live="polite">
            {outcome.results.map(result => (
              <li key={result.concept} className={`accounting-rule-result accounting-rule-${result.status}`}>
                <div className="accounting-rule-head">
                  <span className="accounting-rule-status">{label(...STATUS[result.status])}</span>
                  <span className="accounting-rule-label">{result.label}</span>
                </div>
                {result.status === "unknown" && result.missing.length > 0 && (
                  <div className="accounting-rule-note">
                    {label("Needed: ", "判定に必要な項目：")}{result.missing.map(key => fieldLabel.get(key) ?? key).join("、")}
                  </div>
                )}
                {result.status === "unknown" && result.otherNeeds.length > 0 && (
                  <div className="accounting-rule-note">{result.otherNeeds.join(" ")}</div>
                )}
                {result.citations.length > 0 && (
                  <div className="accounting-rule-sources">
                    {label("Sources: ", "根拠：")}
                    {result.citations.map((c, i) => (
                      <React.Fragment key={c.id}>
                        {i > 0 && "、"}
                        {c.resource
                          ? <a href="#" onClick={e => { e.preventDefault(); openSource(c.resource!); }}>{c.title ?? c.id}</a>
                          : <span>{c.title ?? c.id}</span>}
                      </React.Fragment>
                    ))}
                  </div>
                )}
                <details>
                  <summary>{label("Reasoning", "判定の根拠")}</summary>
                  <pre className="accounting-rule-explanation">{result.explanation}</pre>
                </details>
              </li>
            ))}
          </ul>
        )}
      <p className="accounting-rule-disclaimer">
        {label(
          "The result follows the ontology's rules only. Check the cited provisions and consult a professional before filing.",
          "結果はオントロジーの規則に沿った判定です。申告に使う前に、根拠の条文を確かめ、専門家に相談してください。",
        )}
      </p>
    </div>
  );
}
