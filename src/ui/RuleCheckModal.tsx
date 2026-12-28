import * as React from "preact/compat";
import { createRoot } from "preact/compat/client";
import { App, FuzzySuggestModal, getLanguage, Modal, normalizePath, Notice, TFile } from "obsidian";
import type { Schema } from "onto-ts";
import type { AccountingSettings } from "../types";
import { initialRuleAnswers, JP_TAX_PREFIX, taxNotePaths, taxSubjects, taxTopics, type TaxSubject, type RuleEntry } from "../core/rule-entry";
import { localDate } from "../format";
import { OntologyForm } from "obsidian-ontology-form";
import { formAnswers, loadRuleBook, subjectConcepts } from "../core/rule-check";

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
    this.root?.render(<RuleCheck app={this.app} file={this.file} schema={this.schema} entry={this.entry} profile={this.profile}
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

function RuleCheck({ app, file, schema, openSource, entry, review, profile, bundle }: {
  app: App; file: TFile;
  bundle?: { topic: TaxSubject; subjects: TaxSubject[]; switchTo: (topic: TaxSubject) => Promise<void> };
  profile?: AccountingSettings["taxProfile"];
  schema: Schema; openSource: (resource: string) => void; entry?: RuleEntry; review?: string;
}) {
  const lang = getLanguage();
  const jp = schema.prefix === JP_TAX_PREFIX;
  return <div className="accounting-rule-check">
    {review && review <= localDate() && <p className="onto-form-needed" role="alert">
      {label(`Review date reached (${review}). Check for a newer edition before using these rules.`,
        `見直し日（${review}）を迎えています。利用前に配布元で改訂の有無を確認してください。`)}
    </p>}
    <OntologyForm schema={schema} lang={lang} openSource={openSource} sourcePath={file.path} storage={app}
      initialSubject={jp ? entry?.subject : undefined} bundle={bundle}
      subjectLabel={name => jp && (bundle || lang.startsWith("ja")) && Object.prototype.hasOwnProperty.call(taxSubjects, name)
        ? taxSubjects[name as TaxSubject] : undefined}
      initialAnswers={name => formAnswers(initialRuleAnswers(schema, name, entry, profile))}
      notice={concept => jp && <div className="onto-form-note">
        {label("Sample rules without professional review. Check the applicable period and sources.",
          "専門家未確認の見本です。適用期間と出典を確認してください。")}
        {(entry || profile) && (concept === "Asset" || concept === "BlueReturn") && label(
          " Check the suggested values. Changes here leave the entry unchanged.",
          "初期値は候補です。判定欄で修正しても仕訳は変わりません。")}
        {concept === "Asset" && schema.properties.get("method")?.range === "AssetMethod" &&
          <div>{label(
            "Optional method check — shogaku (expense in full), ikkatsu (pooled), chusho_tokurei (small business exception), normal (ordinary depreciation).",
            "確認する処理は任意です。shogaku（少額資産等）、ikkatsu（一括償却）、chusho_tokurei（中小特例）、normal（通常償却）から一つ選べます。",
          )}</div>}
      </div>} />
    <p className="accounting-rule-disclaimer">
      {label(
        "The result follows the ontology's rules only. Check the cited provisions and consult a professional before filing.",
        "結果はオントロジーの規則に沿った判定です。申告に使う前に、根拠の条文を確かめ、専門家に相談してください。",
      )}
    </p>
  </div>;
}
