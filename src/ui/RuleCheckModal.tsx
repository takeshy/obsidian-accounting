import * as React from "preact/compat";
import { createRoot } from "preact/compat/client";
import { App, FuzzySuggestModal, getLanguage, Modal, normalizePath, Notice, TFile } from "obsidian";
import type { Schema } from "onto-ts";
import type { AccountingSettings } from "../types";
import { initialRuleAnswers, JP_TAX_PREFIX, outsideTaxPeriod, percentToBasisPoints, taxNotePaths, taxSubjects, taxTopics, type TaxSubject, type RuleEntry } from "../core/rule-entry";
import { notifyError } from "./notice";
import { localDate } from "../format";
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
    .filter(file => taxTopics.some(topic => taxNotePaths[topic] === file.path)
      || /\.jsonld$/i.test(file.name) || /(?:^|\.)ontology\.(?:md|json)$/i.test(file.name)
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
  constructor(app: App, private file: TFile, private schema: Schema, private entry?: RuleEntry, private profile?: AccountingSettings["taxProfile"]) { super(app); }

  static async open(app: App, file: TFile, entry?: RuleEntry, profile?: AccountingSettings["taxProfile"]): Promise<void> {
    const schema = loadRuleBook(await app.vault.cachedRead(file), getLanguage());
    if (subjectConcepts(schema).length === 0) {
      new Notice(label("This ontology has no rules with supported input fields.", "入力フォームで判定できるルールがありません。"));
      return;
    }
    new RuleCheckModal(app, file, schema, entry, profile).open();
  }

  onOpen() {
    this.modalEl.addClass("accounting-rule-modal");
    this.root = createRoot(this.contentEl);
    this.renderBook();
  }

  private renderBook() {
    this.setTitle(this.schema.title ?? label("Check rules", "ルールで判定"));
    const review: unknown = this.app.metadataCache.getFileCache(this.file)?.frontmatter?.stale_after;
    const topic = this.schema.prefix === JP_TAX_PREFIX && taxTopics.find(name =>
      taxNotePaths[name] === this.file.path && this.schema.concepts.has(name));
    this.root?.render(<RuleCheck schema={this.schema} entry={this.entry} profile={this.profile}
      bundle={topic ? {
        topic, subjects: taxTopics.filter(name => this.app.vault.getFileByPath(taxNotePaths[name])),
        switchTo: next => this.switchTopic(next),
      } : undefined}
      review={typeof review === "string" && /^\d{4}-\d\d-\d\d$/.test(review) ? review : undefined}
      openSource={resource => this.openSource(resource)} />);
  }

  /** Keep the form mounted so answers survive a change of topic. Read just one definition. */
  private async switchTopic(subject: TaxSubject) {
    const file = this.app.vault.getFileByPath(taxNotePaths[subject]);
    if (!file) throw new Error(label("Missing rule file", "判定ノートがありません") + " " + taxNotePaths[subject]);
    const schema = loadRuleBook(await this.app.vault.cachedRead(file), getLanguage());
    if (schema.prefix !== JP_TAX_PREFIX || !subjectConcepts(schema).includes(subject))
      throw new Error(label("Unexpected rule definition", "判定ノートの内容を確認してください") + " " + file.path);
    if (!this.root) return;
    this.file = file;
    this.schema = schema;
    this.renderBook();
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
    if (this.schema.prefix === JP_TAX_PREFIX && !this.app.vault.getFileByPath(path)) {
      new Notice(label("Source missing. Extract Knowledge/jp-tax-okf/sources/ at the vault root.",
        "出典が見つかりません。Vault 直下の Knowledge/jp-tax-okf/sources/ を確認してください。"));
      return;
    }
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

function Sources({ citations, openSource }: {
  citations: Judgement["citations"]; openSource: (resource: string) => void;
}) {
  if (!citations.length) return null;
  const links = citations.map(c => c.resource
    ? <a key={c.id} href="#" onClick={e => { e.preventDefault(); openSource(c.resource!); }}>{c.title ?? c.id}</a>
    : <span key={c.id}>{c.title ?? c.id}</span>);
  return links.length === 1
    ? <div className="accounting-rule-sources">{label("Sources: ", "根拠：")}{links}</div>
    : <details className="accounting-rule-sources">
      <summary>{label(`Sources (${links.length})`, `出典（${links.length}件）`)}</summary>
      <ul>{links.map((link, i) => <li key={citations[i].id}>{link}</li>)}</ul>
    </details>;
}

function FieldInput({ field, value, missing, onChange, percent }: {
  percent?: boolean;
  field: RuleField;
  value: Answer | undefined;
  missing: boolean;
  onChange: (value: Answer | undefined) => void;
}) {
  const id = `accounting-rule-${fieldKey(field).replace(/\//g, "-")}`;
  const className = missing ? "accounting-rule-missing" : undefined;
  const [invalid, setInvalid] = React.useState(false);
  let input: React.ReactNode;
  if (percent) {
    input = <>
      <input id={id} className={className} type="number" min="0" max="100" step="0.01"
        defaultValue={typeof value === "number" ? String(value / 100) : ""} placeholder="50"
        aria-invalid={invalid} onInput={e => {
          const text = e.currentTarget.value;
          const share = percentToBasisPoints(text);
          setInvalid(e.currentTarget.validity.badInput || (text !== "" && share === undefined));
          onChange(share);
        }} />
      {invalid && <small className="accounting-rule-needed" role="alert">
        {label("Enter 0–100 with up to two decimal places.", "0～100 の範囲で小数第2位まで入力してください。")}
      </small>}
    </>;
  } else if (field.type === "boolean") {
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

function RuleCheck({ schema, openSource, entry, review, profile, bundle }: {
  bundle?: { topic: TaxSubject; subjects: TaxSubject[]; switchTo: (topic: TaxSubject) => Promise<void> };
  profile?: AccountingSettings["taxProfile"];
  schema: Schema; openSource: (resource: string) => void; entry?: RuleEntry; review?: string;
}) {
  const lang = getLanguage();
  const subjects = React.useMemo(() => bundle?.subjects ?? subjectConcepts(schema), [schema, bundle]);
  const jp = schema.prefix === JP_TAX_PREFIX;
  const [selected, setConcept] = React.useState(jp && entry?.subject && subjects.includes(entry.subject) ? entry.subject : subjects[0]);
  const concept = bundle?.topic ?? selected;
  const [switching, setSwitching] = React.useState(false);
  const [showAll, setShowAll] = React.useState(false);
  const form: RuleForm = React.useMemo(() => ruleForm(schema, concept, lang), [schema, concept, lang]);
  const [bySubject, setBySubject] = React.useState(() => new Map<string, RuleAnswers>());
  const answers = React.useMemo(() => bySubject.get(concept) ?? initialRuleAnswers(schema, concept, entry, profile),
    [bySubject, schema, concept, entry, profile]);

  const outcome = React.useMemo((): { results: Judgement[] } | { error: string } => {
    try {
      return { results: checkRules(schema, form, answers, lang) };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }, [schema, form, answers, lang]);

  const results = "results" in outcome ? outcome.results : [];
  const outside = results.filter(r => outsideTaxPeriod(schema, r.concept, answers));
  const active = results.filter(r => !outside.includes(r));
  const missing = new Set(active.flatMap(r => r.missing));
  const fields = form.fields.map(f => jp && !f.group && f.property === "business_share_bp" && f.type === "integer"
    ? { ...f, label: label("Business use (%)", "業務に必要な割合（%）"), percent: true }
    : { ...f, percent: false });
  const fieldLabel = new Map(fields.map(f => [fieldKey(f), f.label]));

  const setAnswer = (field: RuleField, value: Answer | undefined) => {
    const next = field.group
      ? { ...answers, related: { ...answers.related, [field.group]: { ...answers.related[field.group], [field.property]: value } } }
      : { ...answers, values: { ...answers.values, [field.property]: value } };
    setBySubject(prev => new Map(prev).set(concept, next));
  };
  const own = fields.filter(f => !f.group);
  const relevant = own.filter(f => !jp || !results.length || missing.has(f.property)
    || answers.values[f.property] !== undefined || ["tax_year", "acquired_on", "business_share_bp"].includes(f.property));
  const hidden = own.length - relevant.length;
  return (
    <div className="accounting-rule-check">
      {review && review <= localDate() && <p className="accounting-rule-needed" role="alert">
        {label(`Review date reached (${review}). Check for a newer edition before using these rules.`,
          `見直し日（${review}）を迎えています。利用前に配布元で改訂の有無を確認してください。`)}
      </p>}
      {subjects.length > 1 && (
        <div className="accounting-form">
          <label htmlFor="accounting-rule-subject">{label("What to check", "判定する対象")}</label>
          <select id="accounting-rule-subject" value={concept} disabled={switching} onChange={e => {
            const next = e.currentTarget.value;
            if (bundle) {
              setSwitching(true);
              void bundle.switchTo(next as TaxSubject).catch(notifyError).finally(() => setSwitching(false));
            } else setConcept(next);
            setShowAll(false);
          }}>
            {subjects.map(name => <option key={name} value={name}>{jp && (bundle || lang.startsWith("ja")) && Object.prototype.hasOwnProperty.call(taxSubjects, name) ? taxSubjects[name as TaxSubject] : conceptLabel(schema, name, lang)}</option>)}
          </select>
        </div>
      )}
      {schema.prefix === JP_TAX_PREFIX && <div className="accounting-rule-note">
        {label("Sample rules without professional review. Check the applicable period and sources.",
          "専門家未確認の見本です。適用期間と出典を確認してください。")}
        {(entry || profile) && (concept === "Asset" || concept === "BlueReturn") && label(
          " Check the suggested values. Changes here leave the entry unchanged.",
          "初期値は候補です。判定欄で修正しても仕訳は変わりません。")}
      </div>}
      {own.length > 0 && <fieldset key={concept} className="accounting-rule-fields">
        <legend>{form.conceptLabel}</legend>
        {(showAll ? own : relevant).map(field => (
          <FieldInput percent={field.percent} key={fieldKey(field)} field={field} value={answers.values[field.property]} missing={missing.has(fieldKey(field))}
            onChange={value => setAnswer(field, value)} />
        ))}
        {hidden > 0 && <button type="button" className="accounting-link" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? label("Hide extra questions", "不要な質問を折りたたむ") : label(`Show other questions (${hidden})`, `今の判定に不要な質問を表示（${hidden}件）`)}
        </button>}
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
            {active.map(result => (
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
                <Sources citations={result.citations} openSource={openSource} />
                <details>
                  <summary>{label("Reasoning", "判定の根拠")}</summary>
                  <pre className="accounting-rule-explanation">{result.explanation}</pre>
                </details>
              </li>
            ))}
          </ul>
        )}
      {outside.length > 0 && <details className="accounting-rule-period">
        <summary>{label(`Outside the selected period (${outside.length})`, `対象期間外（${outside.length}件）`)}</summary>
        <ul>{outside.map(r => <li key={r.concept}>{r.label}<Sources citations={r.citations} openSource={openSource} /></li>)}</ul>
      </details>}
      <p className="accounting-rule-disclaimer">
        {label(
          "The result follows the ontology's rules only. Check the cited provisions and consult a professional before filing.",
          "結果はオントロジーの規則に沿った判定です。申告に使う前に、根拠の条文を確かめ、専門家に相談してください。",
        )}
      </p>
    </div>
  );
}
