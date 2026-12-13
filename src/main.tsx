import * as React from "preact/compat";
import { createRoot } from "preact/compat/client";
import {
  App, FileView, FuzzySuggestModal, getLanguage, Modal, normalizePath,
  Notice, Plugin, PluginSettingTab, Setting, type SettingDefinitionItem, TFile, TFolder, WorkspaceLeaf,
} from "obsidian";
import { AiProviders } from "./ai/providers";
import { readLedger, writeLedger } from "./core/document";
import { createFiscalLedger, getFiscalYear, getFiscalYearFileName } from "./core/fiscal";
import { localDate } from "./format";
import { format } from "./core/formatter";
import { getDefaultTemplates } from "./core/templates";
import { GuideModal } from "./guide/GuideModal";
import { setLanguage, t } from "./i18n";
import { LedgerContext, StoreState } from "./store";
import { AccountingSettings, DEFAULT_SETTINGS, JournalTemplate, LedgerData } from "./types";
import { LedgerPanel } from "./ui/LedgerPanel";
import { Icon } from "./ui/Icon";
import { MainView } from "./ui/MainView";
import { notifyError } from "./ui/notice";
import { SettingsPanel } from "./ui/SettingsPanel";

const VIEW = "accounting-ledger";
const extensions = ["beancount", "bean", "ledger"];
const label = (en: string, ja: string) => getLanguage().startsWith("ja") ? ja : en;

interface Preferences {
  accountingSettings: AccountingSettings;
  journalTemplates: JournalTemplate[];
}
type Document = ReturnType<typeof readLedger>;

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
        const next = { ...this.preferences, [key]: value };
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
    this.preferences = {
      accountingSettings: { ...DEFAULT_SETTINGS, ...data?.accountingSettings },
      journalTemplates: data?.journalTemplates ?? getDefaultTemplates(),
    };
    this.ai.connect(this);
    this.registerView(VIEW, leaf => new LedgerView(leaf, this));
    for (const ext of extensions) {
      try { this.registerExtensions([ext], VIEW); }
      catch { console.warn(`Accounting: .${ext} already has a file association.`); }
    }
    this.addCommand({ id: "open-ledger", name: label("Open ledger", "帳簿を開く"), callback: () => this.pick() });
    this.addCommand({ id: "new-ledger", name: label("Create ledger", "帳簿を作成"), callback: () => this.createDialog() });
    this.addCommand({ id: "open-guide", name: t("guide.open"), callback: this.openGuide });
    this.addRibbonIcon("book-open", label("Open accounting ledger", "会計帳簿を開く"), () => {
      if (this.app.vault.getFiles().some(f => extensions.includes(f.extension.toLowerCase()))) this.pick();
      else this.createDialog();
    });
    this.registerEvent(this.app.workspace.on("file-menu", (menu, file) => {
      if (file instanceof TFile && extensions.includes(file.extension.toLowerCase())) {
        menu.addItem(item => item.setTitle(label("Open in Accounting", "会計帳簿として開く")).setIcon("book-open").onClick(() => this.open(file).catch(notifyError)));
      }
    }));
    this.addSettingTab(new AccountingTab(this.app, this));
  }
  private guide?: GuideModal;
  openGuide = () => {
    if (this.guide) return;
    this.guide = new GuideModal(this.app, () => { this.guide = undefined; });
    this.guide.open();
  };
  onunload() {
    this.guide?.close();
  }
  pick() { new LedgerPicker(this.app, file => { void this.open(file).catch(notifyError); }).open(); }
  async open(file: TFile) {
    const ws = this.app.workspace;
    const existing = ws.getLeavesOfType(VIEW).find(l => l.getViewState().state?.file === file.path);
    if (existing) { await ws.revealLeaf(existing); ws.setActiveLeaf(existing, { focus: true }); return; }
    await ws.getLeaf("tab").setViewState({ type: VIEW, state: { file: file.path }, active: true });
  }
  createDialog() {
    const settings = this.preferences.accountingSettings;
    const year = getFiscalYear(localDate(), settings.fiscalYearStartMonth);
    let name = getFiscalYearFileName(year, settings.directory);
    const modal = new Modal(this.app);
    modal.setTitle(label("Create ledger", "帳簿を作成"));
    new Setting(modal.contentEl).setName(label("Vault path", "Vault 内のパス"))
      .addText(input => input.setValue(name).onChange(value => { name = value; }));
    new Setting(modal.contentEl).addButton(button => button.setCta().setButtonText(label("Create", "作成")).onClick(async () => {
      try {
        const path = validatePath(name.trim());
        if (!extensions.includes(path.split(".").pop()?.toLowerCase() ?? "")) throw new Error(label("Use .beancount, .bean or .ledger.", "拡張子は .beancount、.bean、.ledger のいずれかを指定してください。"));
        const ledger = createFiscalLedger(path, settings.fiscalYearStartMonth, settings.defaultCurrency);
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
  private session?: { file: TFile; doc: Document; pending?: string };
  private revision = 0;
  private readRequest = 0;
  constructor(leaf: WorkspaceLeaf, private plugin: AccountingPlugin) { super(leaf); }
  getViewType() { return VIEW; }
  getIcon() { return "book-open"; }
  canAcceptExtension(ext: string) { return extensions.includes(ext.toLowerCase()); }
  protected async onOpen() {
    this.contentEl.addClass("accounting-workspace");
    this.root = createRoot(this.contentEl);
    this.registerEvent(this.app.vault.on("modify", file => {
      if (file === this.file && file instanceof TFile) void this.refresh(file).catch(notifyError);
    }));
  }
  async onLoadFile(file: TFile) { await this.refresh(file); }
  async onRename(file: TFile) { if (this.session?.file === file) this.render(); }
  async onUnloadFile() { this.readRequest++; this.session = undefined; this.root?.render(null); }
  protected async onClose() { this.readRequest++; this.session = undefined; this.root?.unmount(); this.root = undefined; }
  private async refresh(file: TFile) {
    const request = ++this.readRequest;
    const text = await this.app.vault.read(file);
    if (request !== this.readRequest || file !== this.file) return;
    if (this.session?.file === file && (text === this.session.doc.text || text === this.session.pending)) return;
    this.session = { file, doc: readLedger(text) };
    this.revision++;
    this.render();
  }
  private render() {
    const session = this.session;
    if (!session) return;
    const { file, doc } = session;
    const save = async (next: LedgerData) => {
      try {
        if (file !== this.file || session !== this.session || session.doc !== doc || session.pending !== undefined) throw new Error(label("The ledger has changed. Retry your edit.", "帳簿が変更されました。もう一度編集してください。"));
        const text = writeLedger(doc, next, this.plugin.snapshot().accountingSettings.decimalPlaces);
        session.pending = text;
        try {
          await this.app.vault.process(file, current => {
            if (current !== doc.text) throw new Error(label("The file changed on disk. Reopen it before saving.", "ファイルが更新されました。開き直してから保存してください。"));
            return text;
          });
          session.doc = readLedger(text);
        } finally { delete session.pending; }
        if (session === this.session) this.render();
        return true;
      } catch (error) { notifyError(error); return false; }
    };
    this.root?.render(<LedgerWorkspace key={this.revision} plugin={this.plugin} file={file} doc={doc} save={save} />);
  }
}

function LedgerWorkspace({ plugin, file, doc, save }: { plugin: AccountingPlugin; file: TFile; doc: Document; save: (next: LedgerData) => Promise<boolean> }) {
  const prefs = React.useSyncExternalStore(plugin.subscribe, plugin.snapshot);
  const aiProviders = React.useSyncExternalStore(plugin.ai.subscribe, plugin.ai.snapshot);
  const [pane, setPane] = React.useState<"entry" | "reports">("reports");
  const [ui, setUI] = React.useState<Partial<StoreState>>({});
  const parent = file.parent?.isRoot() ? "" : (file.parent?.path ?? "");
  const sibling = (name: string) => parent ? `${parent}/${name}` : name;
  const store = {
    confirm: (message: string) => confirmAction(plugin.app, message),
    activeReport: "dashboard" as const, filterAccount: "", filterQuery: "", filterDateFrom: "", filterDateTo: "", editingTxnId: null,
    ...ui, ledger: doc.ledger, fileName: file.name, settings: { ...prefs.accountingSettings, defaultCurrency: doc.ledger.options.operating_currency || prefs.accountingSettings.defaultCurrency }, templates: prefs.journalTemplates,
    setState: (partial: Partial<StoreState>) => {
      if (partial.editingTxnId) setPane("entry");
      if (partial.activeReport) setPane("reports");
      setUI(old => ({ ...old, ...partial }));
    },
    saveLedger: save,
  };
  const api = {
    app: plugin.app, aiProviders, storage: plugin.storage, openGuide: plugin.openGuide, openLedger: () => plugin.pick(),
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
      aliases: ["defaultCurrency", "dateFormat", "decimalPlaces", "directory", "fiscalYearStart"].map(key => t("settings." + key)),
      render: setting => {
        setting.settingEl.empty();
        const root = createRoot(setting.settingEl.createDiv());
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
