import * as React from "preact/compat";
import { createRoot } from "preact/compat/client";
import {
  App, FileView, FuzzySuggestModal, getLanguage, ItemView, Modal, normalizePath, Platform,
  Notice, Plugin, PluginSettingTab, Setting, type SettingDefinitionItem, TFile, TFolder, type ViewStateResult, WorkspaceLeaf,
} from "obsidian";
import { receiptMime, saveReceipt } from "./receipts";
import { BankRule, mergeRules } from "./core/suggestions";
import { ReportBlock } from "./ui/ReportBlock";
import { AiProviders } from "./ai/providers";
import { createFiscalLedger, defaultTemplate, getFiscalYear, getFiscalYearFileName, getLedgerYear } from "./core/fiscal";
import { isHousehold } from "./core/ledger";
import { householdPath, sameYearHousehold, splitId, updateHousehold, type SplitChange } from "./core/shared-expense";
import type { RuleEntry } from "./core/rule-entry";
import { localDate } from "./format";
import { format } from "./core/formatter";
import { getDefaultTemplates, householdTemplates } from "./core/templates";
import { GuideModal } from "./guide/GuideModal";
import { JpTaxInstaller, type JpTaxInstallation } from "./jp-tax";
import { setLanguage, t } from "./i18n";
import { LedgerSession, type LedgerDocument } from "./session";
import { LedgerContext, StoreState } from "./store";
import { AccountingSettings, DEFAULT_SETTINGS, JournalTemplate, LedgerData, LedgerTemplate, Transaction } from "./types";
import { LedgerPanel } from "./ui/LedgerPanel";
import { Icon } from "./ui/Icon";
import { MainView } from "./ui/MainView";
import { notifyError } from "./ui/notice";
import { findOntologyDocuments, OntologyPicker, RuleCheckModal } from "./ui/RuleCheckModal";
import { JpTaxPanel, SettingsPanel } from "./ui/SettingsPanel";

const VIEW = "accounting-ledger";
const SIDEBAR = "accounting-bookkeeping";
const extensions = ["beancount", "bean", "ledger"];
const label = (en: string, ja: string) => getLanguage().startsWith("ja") ? ja : en;

interface Preferences {
  accountingSettings: AccountingSettings;
  jpTax?: JpTaxInstallation;
  journalTemplates: JournalTemplate[];
  householdTemplates: JournalTemplate[];
  lastModel?: string;
  moveAttachments: boolean;
  bankRules: BankRule[];
}

class LedgerPicker extends FuzzySuggestModal<TFile> {
  constructor(app: App, private choose: (file: TFile) => void) {
    super(app);
    this.setPlaceholder(label("Open ledger…", "帳簿を開く…"));
  }
  getItems() { return this.app.vault.getFiles().filter(f => extensions.includes(f.extension.toLowerCase())); }
  getItemText(file: TFile) { return file.path; }
  onChooseItem(file: TFile) { this.choose(file); }
}

export default class AccountingPlugin extends Plugin {
  readonly ai = new AiProviders();
  jpTax!: JpTaxInstaller;
  private preferences!: Preferences;
  private writes: Promise<void> = Promise.resolve();
  private listeners = new Set<() => void>();
  snapshot = () => this.preferences;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  storage = {
    get: async (key: string) => this.preferences[key as keyof Preferences],
    set: (key: string, value: unknown) => {
      const write = this.writes.then(async () => {
        const next = { ...this.preferences, [key]: key === "bankRules"
          ? mergeRules(this.preferences.bankRules, value as BankRule[]) : value };
        if (key === "accountingSettings" && next.accountingSettings.directory) validatePath(next.accountingSettings.directory);
        await this.saveData(next);
        this.preferences = next;
        for (const update of this.listeners) update();
      });
      this.writes = write.catch(() => {});
      return write;
    },
  };
  async onload() {
    setLanguage(getLanguage());
    const data = await this.loadData() as Partial<Preferences> | null;
    // A previous standalone secret reference is not an authorization to use a hub account.
    const decision = data?.accountingSettings?.decision;
    this.preferences = {
      accountingSettings: { ...DEFAULT_SETTINGS, ...data?.accountingSettings,
        decision: decision?.modelId ? { provider: decision.provider, modelId: decision.modelId } : undefined },
      jpTax: data?.jpTax,
      lastModel: data?.lastModel,
      moveAttachments: data?.moveAttachments !== false,
      bankRules: data?.bankRules ?? [],
      journalTemplates: data?.journalTemplates ?? getDefaultTemplates(),
      householdTemplates: data?.householdTemplates ?? householdTemplates(),
    };
    this.jpTax = new JpTaxInstaller(this.app, data?.jpTax, record => this.storage.set("jpTax", record));
    this.ai.connect(this);
    this.registerMarkdownCodeBlockProcessor("accounting", (source, el, ctx) => {
      ctx.addChild(new ReportBlock(el, this.app.vault, source, this.snapshot, this.subscribe));
    });
    const panelTitle = label("Open bookkeeping panel", "帳簿管理を開く");
    this.registerView(VIEW, leaf => new LedgerView(leaf, this));
    if (!Platform.isMobile) {
      this.registerView(SIDEBAR, leaf => new BookkeepingView(leaf, this));
      this.addCommand({ id: "open-bookkeeping", name: panelTitle, callback: () => this.showSidebar() });
      this.registerEvent(this.app.workspace.on("active-leaf-change", leaf => {
        if (leaf?.view instanceof LedgerView) leaf.view.activate();
      }));
      this.app.workspace.onLayoutReady(() => {
        if (this.unloaded) return;
        this.app.workspace.getActiveViewOfType(LedgerView)?.activate();
        void this.ensureSidebar().catch(notifyError);
      });
    }
    this.registerEvent(this.app.vault.on("modify", file => {
      if (file instanceof TFile) void this.sessions.get(file)?.refresh().catch(notifyError);
    }));
    this.registerEvent(this.app.vault.on("delete", file => {
      if (file instanceof TFile) this.forget(file);
    }));
    this.registerEvent(this.app.vault.on("rename", file => {
      if (!(file instanceof TFile)) return;
      const session = this.sessions.get(file);
      if (!session) return;
      if (!extensions.includes(file.extension.toLowerCase())) return this.forget(file);
      session.renamed();
      if (session === this.selected) this.renderSidebar();
    }));
    for (const ext of extensions) {
      try { this.registerExtensions([ext], VIEW); }
      catch { console.warn(`Accounting: .${ext} already has a file association.`); }
    }
    this.addCommand({ id: "open-ledger", name: label("Open ledger", "帳簿を開く"), callback: () => this.pick() });
    this.addCommand({ id: "new-ledger", name: label("Create ledger", "帳簿を作成"), callback: () => this.createDialog() });
    this.addCommand({ id: "open-guide", name: t("guide.open"), callback: this.openGuide });
    this.addCommand({ id: "check-rules", name: label("Check rules with an OKF ontology", "OKF のルールで判定"), callback: () => this.checkRules() });
    const ribbon = Platform.isMobile ? label("Open accounting ledger", "会計帳簿を開く") : panelTitle;
    this.addRibbonIcon("book-open", ribbon, () => {
      if (!Platform.isMobile) return this.showSidebar();
      if (this.app.vault.getFiles().some(f => extensions.includes(f.extension.toLowerCase()))) this.pick();
      else this.createDialog();
    });
    this.registerEvent(this.app.workspace.on("file-menu", (menu, file) => {
      if (file instanceof TFile && receiptMime(file.extension) && this.ai.snapshot().length) {
        menu.addItem(item => item.setTitle(t("receipt.menu")).setIcon("receipt").onClick(() => {
          const start = async (ledger: TFile) => {
            if (!this.selected || this.selected.file !== ledger) await this.open(ledger);
            const session = this.sessions.get(ledger);
            if (!session) throw new Error(t("file.changed"));
            if (!session.snapshot().doc) await session.refresh();
            session.setUI({ receipt: file });
            if (!Platform.isMobile) this.showSidebar();
          };
          if (this.selected) void start(this.selected.file).catch(notifyError);
          else new LedgerPicker(this.app, ledger => { void start(ledger).catch(notifyError); }).open();
        }));
      }
      if (file instanceof TFile && extensions.includes(file.extension.toLowerCase())) {
        menu.addItem(item => item.setTitle(label("Open in Accounting", "会計帳簿として開く")).setIcon("book-open").onClick(() => this.open(file).catch(notifyError)));
      }
    }));
    this.addSettingTab(new AccountingTab(this.app, this));
  }
  private unloaded = false;
  private sidebarOpening?: Promise<WorkspaceLeaf>;
  private sessions = new Map<TFile, LedgerSession>();
  private selected?: LedgerSession;
  private nextId = 0;

  private async ensureSidebar() {
    if (this.sidebarOpening) return this.sidebarOpening;
    const ws = this.app.workspace;
    const existing = ws.getLeavesOfType(SIDEBAR)[0];
    if (existing) return existing;
    const leaf = ws.getRightLeaf(false);
    if (!leaf) return null;
    this.sidebarOpening = leaf.setViewState({ type: SIDEBAR, active: false }).then(() => leaf);
    try { return await this.sidebarOpening; }
    finally { this.sidebarOpening = undefined; }
  }

  showSidebar() {
    void this.ensureSidebar().then(leaf => {
      if (leaf && !this.unloaded) return this.app.workspace.revealLeaf(leaf);
    }).catch(notifyError);
  }

  private renderSidebar() {
    if (Platform.isMobile || this.unloaded) return;
    if (this.app.workspace.layoutReady) this.app.workspace.requestSaveLayout();
    for (const leaf of this.app.workspace.getLeavesOfType(SIDEBAR)) {
      if (leaf.view instanceof BookkeepingView) leaf.view.render();
    }
  }

  sidebarState() {
    return { selected: this.selected, sessions: [...this.sessions.values()] };
  }

  private sessionFor(file: TFile) {
    let session = this.sessions.get(file);
    if (!session) {
      session = new LedgerSession(file, ++this.nextId, this.app.vault);
      this.sessions.set(file, session);
    }
    return session;
  }

  // The workspace stores just the target path. A live report selection takes
  // precedence over a deferred sidebar restored later by Obsidian.
  async restoreTarget(path: string) {
    if (this.selected || this.unloaded) return;
    const file = this.app.vault.getFileByPath(path);
    if (!file || !extensions.includes(file.extension.toLowerCase())) return;
    const session = this.sessionFor(file);
    this.select(session);
    await session.refresh();
  }

  attach(file: TFile) {
    const session = this.sessionFor(file);
    session.reports++;
    return session;
  }

  async saveBook(session: LedgerSession, doc: LedgerDocument, next: LedgerData, change?: SplitChange) {
    const { decimalPlaces, fiscalYearStartMonth } = this.preferences.accountingSettings;
    const previous = householdPath(change?.before);
    const path = householdPath(change?.after) || previous;
    if (!change || !path) return session.save(doc, next, decimalPlaces);
    try {
      const file = this.app.vault.getFileByPath(validatePath(path));
      if (!file || file === session.file || !extensions.includes(file.extension.toLowerCase())) throw new Error(t("split.target"));
      // A moved file can be selected again only if the original path is gone.
      // updateHousehold still checks the stable ID and complete previous entry.
      if (previous && change.after && (!householdPath(change.after) ||
          (previous !== path && this.app.vault.getFileByPath(previous)))) throw new Error(t("split.target"));
      const id = splitId(change.after ?? change.before);
      if (doc.ledger.transactions.filter(txn => splitId(txn) === id).length !== (splitId(change.before) ? 1 : 0)) {
        throw new Error(t("split.conflict"));
      }
      const household = this.attach(file);
      try {
        if (!household.snapshot().doc) await household.refresh();
        const target = household.snapshot().doc;
        const year = getLedgerYear(session.file.name, doc.ledger, fiscalYearStartMonth);
        if (!target || file.path !== path || !sameYearHousehold(target.ledger, path, year, fiscalYearStartMonth)) {
          throw new Error(t("split.target"));
        }
        return await session.save(doc, next, decimalPlaces, {
          session: household, doc: target, next: updateHousehold(target.ledger, change),
        });
      } finally { this.detach(household); }
    } catch (error) { notifyError(error); return false; }
  }

  detach(session: LedgerSession) {
    session.reports--;
    if (!session.reports && session !== this.selected && this.sessions.get(session.file) === session) this.forget(session.file);
  }

  private forget(file: TFile) {
    const session = this.sessions.get(file);
    if (!session) return;
    this.sessions.delete(file);
    if (session === this.selected) this.selected = undefined;
    session.close();
    this.renderSidebar();
  }

  select(session: LedgerSession) {
    if (Platform.isMobile || session === this.selected || this.sessions.get(session.file) !== session) return;
    const previous = this.selected;
    this.selected = session;
    if (previous && !previous.reports) this.forget(previous.file);
    else this.renderSidebar();
  }

  private guide?: GuideModal;
  openGuide = () => {
    if (this.guide) return;
    this.guide = new GuideModal(this.app, () => { this.guide = undefined; });
    this.guide.open();
  };
  checkTax = (entry?: RuleEntry) => this.checkRules(entry, true);
  checkRules(entry?: RuleEntry, taxOnly = false) {
    const files = taxOnly ? [this.jpTax.fileFor(entry?.subject)].filter((file): file is TFile => !!file) : findOntologyDocuments(this.app);
    const open = (file: TFile) => { void RuleCheckModal.open(this.app, file, entry, this.preferences.accountingSettings.taxProfile).catch(notifyError); };
    if (files.length === 0) {
      if (!getLanguage().startsWith("ja")) {
        new Notice("No ontology found. Add a .jsonld file or a note with a jsonld block and the property type: Ontology.");
        return;
      }
      const modal = new Modal(this.app);
      modal.setTitle(t("txn.checkRules"));
      const root = createRoot(modal.contentEl);
      modal.onClose = () => root.unmount();
      root.render(<div className="accounting-settings">
        {taxOnly ? "初回は税務ルールを取り込み、続けて「税務判定」を押してください。" : "Vault に判定用の定義がありません。お持ちの .jsonld ファイルや ontology.md を置くか、次の見本を取り込めます。"}
        <JpTaxPanel installer={this.jpTax} onCheck={() => { modal.close(); this.checkTax(entry); }} />
      </div>);
      modal.open();
      return;
    }
    if (files.length === 1) open(files[0]);
    else new OntologyPicker(this.app, files, open).open();
  }
  onunload() {
    this.unloaded = true;
    this.guide?.close();
    for (const session of this.sessions.values()) session.close();
    this.sessions.clear();
    this.selected = undefined;
  }
  pick() { new LedgerPicker(this.app, file => { void this.open(file).catch(notifyError); }).open(); }
  async open(file: TFile) {
    const ws = this.app.workspace;
    const existing = ws.getLeavesOfType(VIEW).find(l => l.getViewState().state?.file === file.path);
    if (existing) {
      await ws.revealLeaf(existing);
      ws.setActiveLeaf(existing, { focus: true });
      if (existing.view instanceof LedgerView) existing.view.activate();
    } else {
      await ws.getLeaf("tab").setViewState({ type: VIEW, state: { file: file.path }, active: true });
    }
    if (!Platform.isMobile) this.showSidebar();
  }
  createDialog() {
    const settings = this.preferences.accountingSettings;
    const year = getFiscalYear(localDate(), settings.fiscalYearStartMonth);
    let template = defaultTemplate(settings.defaultCurrency);
    const suggestedPath = () => getFiscalYearFileName(year, settings.directory, template);
    let name = suggestedPath();
    const modal = new Modal(this.app);
    modal.setTitle(label("Create ledger", "帳簿を作成"));
    const type = new Setting(modal.contentEl).setName(t("book.type"));
    const pathSetting = new Setting(modal.contentEl).setName(label("Vault path", "Vault 内のパス"));
    pathSetting.addText(input => {
      input.setValue(name).onChange(value => { name = value; });
      type.addDropdown(dropdown => dropdown
        .addOption("japan_sole_proprietor", t("book.business"))
        .addOption("household", t("book.household"))
        .addOption("default", t("book.default"))
        .setValue(template).onChange(value => {
          const auto = name === suggestedPath();
          template = value as LedgerTemplate;
          if (auto) {
            name = suggestedPath();
            input.setValue(name);
          }
        }));
    });
    new Setting(modal.contentEl).addButton(button => button.setCta().setButtonText(label("Create", "作成")).onClick(async () => {
      try {
        const path = validatePath(name.trim());
        if (!extensions.includes(path.split(".").pop()?.toLowerCase() ?? "")) throw new Error(label("Use .beancount, .bean or .ledger.", "拡張子は .beancount、.bean、.ledger のいずれかを指定してください。"));
        const ledger = createFiscalLedger(path, settings.fiscalYearStartMonth, settings.defaultCurrency, template);
        const file = await this.create(path, format(ledger, settings.decimalPlaces));
        modal.close(); await this.open(file);
      } catch (error) { notifyError(error); }
    }));
    modal.open();
  }
  async create(path: string, content: string) {
    path = validatePath(path);
    const vault = this.app.vault;
    const folder = path.split("/").slice(0, -1).join("/");
    if (folder && !vault.getAbstractFileByPath(folder)) {
      try { await vault.createFolder(folder); }
      catch (error) { if (!(vault.getAbstractFileByPath(folder) instanceof TFolder)) throw error; }
    }
    return vault.create(path, content);
  }
}

function confirmAction(app: App, message: string): Promise<boolean> {
  return new Promise(resolve => {
    const modal = new Modal(app);
    modal.setTitle(label("Confirm", "確認"));
    modal.contentEl.createEl("p", { text: message });
    modal.onClose = () => resolve(false);
    new Setting(modal.contentEl)
      .addButton(button => button.setButtonText(label("Cancel", "キャンセル")).onClick(() => modal.close()))
      .addButton(button => button.setCta().setButtonText(label("Continue", "続行")).onClick(() => {
        resolve(true);
        modal.close();
      }));
    modal.open();
  });
}

function validatePath(input: string) {
  if (!input || input.startsWith("/") || input.includes("\\") || input.split("/").some(part => part === ".." || part === "." || part.startsWith("."))) {
    throw new Error(label("Enter a path inside the vault.", "Vault 内のパスを入力してください。"));
  }
  return normalizePath(input);
}

class LedgerView extends FileView {
  private root?: ReturnType<typeof createRoot>;
  private session?: LedgerSession;
  constructor(leaf: WorkspaceLeaf, private plugin: AccountingPlugin) { super(leaf); }
  getViewType() { return VIEW; }
  getIcon() { return "book-open"; }
  canAcceptExtension(ext: string) { return extensions.includes(ext.toLowerCase()); }
  protected async onOpen() {
    this.contentEl.addClass("accounting-workspace");
    this.root = createRoot(this.contentEl);
    if (!Platform.isMobile) this.addAction("book-open", t("pane.entry"), () => {
      this.activate();
      this.plugin.showSidebar();
    });
  }
  activate() {
    if (this.session) this.plugin.select(this.session);
  }
  async onLoadFile(file: TFile) {
    this.release();
    const session = this.session = this.plugin.attach(file);
    if (!Platform.isMobile && this.app.workspace.getActiveViewOfType(LedgerView) === this) {
      this.activate();
      if (this.app.workspace.layoutReady) this.plugin.showSidebar();
    }
    this.root?.render(<LedgerWorkspace key={session.id} plugin={this.plugin} session={session} mode={Platform.isMobile ? "combined" : "report"} />);
    await session.refresh();
  }
  private release() {
    if (this.session) this.plugin.detach(this.session);
    this.session = undefined;
    this.root?.render(null);
  }
  async onUnloadFile() { this.release(); }
  protected async onClose() { this.release(); this.root?.unmount(); this.root = undefined; }
}

class BookkeepingView extends ItemView {
  private root?: ReturnType<typeof createRoot>;
  constructor(leaf: WorkspaceLeaf, private plugin: AccountingPlugin) { super(leaf); }
  getViewType() { return SIDEBAR; }
  getDisplayText() { return t("pane.entry"); }
  getState() {
    return { ledgerPath: this.plugin.sidebarState().selected?.file.path };
  }
  async setState(state: unknown, result: ViewStateResult) {
    await super.setState(state, result);
    if (state && typeof state === "object" && "ledgerPath" in state && typeof state.ledgerPath === "string") {
      await this.plugin.restoreTarget(state.ledgerPath).catch(notifyError);
      this.render();
    }
  }
  getIcon() { return "book-open"; }
  protected async onOpen() {
    this.contentEl.addClass("accounting-workspace", "accounting-sidebar");
    this.root = createRoot(this.contentEl);
    this.render();
  }
  protected async onClose() { this.root?.unmount(); this.root = undefined; }
  render() {
    const { selected, sessions } = this.plugin.sidebarState();
    this.root?.render(<>
      <div className="accounting-target">
        {selected && <strong>{selected.file.path}</strong>}
        <button onClick={() => this.plugin.pick()}>{label("Open ledger", "帳簿を開く")}</button>
        <button onClick={() => this.plugin.createDialog()}>{label("Create ledger", "帳簿を作成")}</button>
      </div>
      {!selected && <div className="accounting-panel">
        <h3>{t("pane.entry")}</h3>
        <p>{label("Open or create a ledger to record transactions here.", "帳簿を開くか作成すると、ここで仕訳を入力できます。")}</p>
        <button className="accounting-link" onClick={this.plugin.openGuide}>{t("guide.open")}</button>
      </div>}
      {/* Keep drafts mounted while switching between open ledgers. */}
      {sessions.map(session => <div className="accounting-book" key={session.id} hidden={selected !== session}>
        <LedgerWorkspace plugin={this.plugin} session={session} mode="entry" />
      </div>)}
    </>);
  }
}

interface WorkspaceProps {
  plugin: AccountingPlugin;
  session: LedgerSession;
  mode: "combined" | "report" | "entry";
}

function LedgerWorkspace(props: WorkspaceProps) {
  const { doc, revision, ui } = React.useSyncExternalStore(props.session.subscribe, props.session.snapshot);
  return doc ? <LedgerContent key={revision} {...props} doc={doc} ui={ui} /> : null;
}

function LedgerContent({ plugin, session, mode, doc, ui }: WorkspaceProps & {
  doc: LedgerDocument;
  ui: Partial<StoreState>;
}) {
  const { file } = session;
  const prefs = React.useSyncExternalStore(plugin.subscribe, plugin.snapshot);
  const aiProviders = React.useSyncExternalStore(plugin.ai.subscribe, plugin.ai.snapshot);
  const decisionModels = React.useSyncExternalStore(plugin.ai.subscribe, plugin.ai.decisionSnapshot);
  const [pane, setPane] = React.useState<"entry" | "reports">("reports");
  const parent = file.parent?.isRoot() ? "" : (file.parent?.path ?? "");
  const sibling = (name: string) => parent ? `${parent}/${name}` : name;
  React.useEffect(() => {
    if (mode === "combined" && ui.receipt) setPane("entry");
  }, [mode, ui.receipt]);
  const store = {
    path: file.path,
    vault: plugin.app.vault,
    async openDocument(path: string) {
      const target = plugin.app.vault.getFileByPath(validatePath(path));
      if (!target) throw new Error(t("receipt.missing"));
      await plugin.app.workspace.getLeaf("tab").openFile(target);
    },
    confirm: (message: string) => confirmAction(plugin.app, message),
    activeReport: "dashboard" as const, filterAccount: "", filterQuery: "", filterDateFrom: "", filterDateTo: "", editingTxnId: null,
    ...ui, ledger: doc.ledger, fileName: file.name, settings: { ...prefs.accountingSettings, defaultCurrency: doc.ledger.options.operating_currency || prefs.accountingSettings.defaultCurrency },
    templates: isHousehold(doc.ledger) ? prefs.householdTemplates : prefs.journalTemplates,
    setState: (partial: Partial<StoreState>) => {
      session.setUI(partial);
      if (mode === "combined") {
        if (partial.editingTxnId || partial.copyTxnId) setPane("entry");
        if (partial.activeReport) setPane("reports");
      } else if (mode === "report" && (partial.editingTxnId || partial.copyTxnId)) {
        plugin.select(session);
        plugin.showSidebar();
      } else if (mode === "entry" && partial.activeReport) {
        void plugin.open(file).catch(notifyError);
      }
    },
    saveLedger: (next: LedgerData, change?: SplitChange) => plugin.saveBook(session, doc, next, change),
  };
  const api = {
    jpTax: plugin.jpTax, checkTax: plugin.checkTax,
    checkRules: (entry: RuleEntry) => plugin.checkRules(entry),
    lastModel: prefs.lastModel,
    moveAttachments: prefs.moveAttachments,
    bankRules: prefs.bankRules.filter(rule => rule.ledger === file.path),
    saveReceipt: (txn: Omit<Transaction, "id">, receipt: File) => saveReceipt(plugin.app.vault, file, txn, receipt),
    app: plugin.app, aiProviders, decisionModels, storage: plugin.storage, openGuide: plugin.openGuide, openLedger: () => plugin.pick(),
    async createYear(year: number, ledger: LedgerData) {
      try { await plugin.open(await plugin.create(sibling(`${year}.beancount`), format(ledger, prefs.accountingSettings.decimalPlaces))); }
      catch (error) { notifyError(error); }
    },
    async exportCsv(name: string, content: string) {
      let path = sibling(name);
      for (let i = 1; plugin.app.vault.getAbstractFileByPath(path); i++) path = sibling(name.replace(/\.csv$/i, ` (${i}).csv`));
      const saved = await plugin.create(path, content);
      new Notice(label(`Saved ${saved.path}`, `${saved.path} に保存しました。`));
    },
  };
  if (mode !== "combined") {
    return <LedgerContext.Provider value={store}>
      {mode === "entry" ? <LedgerPanel api={api} /> : <MainView />}
    </LedgerContext.Provider>;
  }
  return (
    <LedgerContext.Provider value={store}>
      <div className="accounting-pane-switch">
        <button aria-pressed={pane === "entry"} onClick={() => setPane("entry")}>
          <Icon name="book" />{t("pane.entry")}
        </button>
        <button aria-pressed={pane === "reports"} onClick={() => setPane("reports")}>
          <Icon name="dashboard" />{t("pane.reports")}
        </button>
      </div>
      <div className="accounting-columns" data-pane={pane}>
        <LedgerPanel api={api} />
        <MainView />
      </div>
    </LedgerContext.Provider>
  );
}

class AccountingTab extends PluginSettingTab {
  private root?: ReturnType<typeof createRoot>;
  constructor(app: App, private plugin: AccountingPlugin) { super(app, plugin); }
  getSettingDefinitions(): SettingDefinitionItem[] {
    return [{
      name: t("plugin.name"),
      aliases: [
        "Decisions API", "Gemini", "OpenRouter", "TypeSafe", "Jev",
        ...["defaultCurrency", "dateFormat", "decimalPlaces", "directory", "fiscalYearStart"].map(key => t("settings." + key)),
        ...(getLanguage().startsWith("ja") ? ["jp-tax-okf", "税務ルール", "オントロジー"] : []),
      ],
      render: setting => {
        setting.settingEl.empty();
        const root = createRoot(setting.settingEl.createDiv("accounting-settings-root"));
        root.render(<SettingsPanel api={this.plugin} language={getLanguage()} />);
        return () => root.unmount();
      },
    }];
  }
  // Obsidian versions before 1.13 call display() directly.
  display() {
    this.hide();
    this.root = createRoot(this.containerEl);
    this.root.render(<SettingsPanel api={this.plugin} language={getLanguage()} />);
  }
  hide() { this.root?.unmount(); this.root = undefined; }
}
