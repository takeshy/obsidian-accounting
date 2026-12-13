import { beforeEach, expect, it, vi } from "vitest";
import type { App, PluginManifest, TFile } from "obsidian";
import { LedgerSession } from "./session";
import { removeTransaction, updateTransaction } from "./core/ledger";
import AccountingPlugin from "./main";

const host = vi.hoisted(() => ({
  platform: { isMobile: false },
  workspace: {
    on: vi.fn(), trigger: vi.fn(), onLayoutReady: vi.fn(), getActiveViewOfType: vi.fn(),
    getLeavesOfType: vi.fn(() => []), getRightLeaf: vi.fn(), revealLeaf: vi.fn(),
  },
  addCommand: vi.fn(), addRibbonIcon: vi.fn(),
  registerView: vi.fn(),
  render: vi.fn(),
  notice: vi.fn(),
  vault: { getFileByPath: vi.fn(), read: vi.fn(), process: vi.fn(), on: vi.fn(), create: vi.fn(), getAbstractFileByPath: vi.fn() },
}));

vi.mock("preact/compat/client", () => ({
  createRoot: () => ({ render: host.render, unmount: vi.fn() }),
}));
vi.mock("obsidian", () => ({
  Plugin: class {
    app = { vault: host.vault, workspace: host.workspace };
    registerView = host.registerView;
    loadData = async () => ({});
    registerExtensions() {}
    registerMarkdownCodeBlockProcessor() {}
    addCommand = host.addCommand;
    addRibbonIcon = host.addRibbonIcon;
    registerEvent() {}
    addSettingTab() {}
  },
  Platform: host.platform,
  MarkdownRenderChild: class {}, ItemView: class {},
  FileView: class {
    app = { vault: host.vault, workspace: host.workspace };
    addAction() {}
    contentEl = { addClass: vi.fn() };
    registerEvent() {}
  },
  getLanguage: () => "en", normalizePath: (path: string) => path,
  FuzzySuggestModal: class {}, PluginSettingTab: class {}, Modal: class {},
  TFile: class {}, TFolder: class {}, Notice: class { constructor(message: string) { host.notice(message); } },
}));

beforeEach(() => {
  vi.clearAllMocks();
  host.platform.isMobile = false;
  host.workspace.getActiveViewOfType.mockReturnValue(null);
});

it("binds Vault writes to the loaded file and rejects stale reads and external edits", async () => {
  const plugin = new AccountingPlugin({} as App, {} as PluginManifest);
  await plugin.onload();
  const view = host.registerView.mock.calls[0][1]({});
  await view.onOpen();
  const a = { path: "A.bean" } as TFile;
  const b = { path: "B.bean" } as TFile;
  const source = '2026-01-01 * "Lunch" #food ^bill\n  Expenses:食費  1.49 USD ; receipt\n  Assets:Cash  -1.49 USD\n';
  const files = new Map([[a, ""], [b, source]]);
  host.vault.read.mockImplementation(async (file: TFile) => files.get(file));
  host.vault.process.mockImplementation(async (file: TFile, change: (old: string) => string) =>
    files.set(file, change(files.get(file)!)));
  let finish!: (text: string) => void;
  host.vault.read.mockImplementationOnce(() => new Promise<string>(resolve => { finish = resolve; }));
  view.file = a;
  const firstRead = view.onLoadFile(a);
  view.file = b;
  await view.onLoadFile(b);
  finish("");
  await firstRead;
  const session: LedgerSession = host.render.mock.lastCall![0].props.session;
  expect(session.file).toBe(b);
  const doc = session.snapshot().doc!;
  const save = (next: typeof doc.ledger) => session.save(doc, next, 2);
  const next = updateTransaction(doc.ledger, doc.ledger.transactions[0].id, { narration: "Dinner" });
  expect(await save(next)).toBe(true);
  expect(files.get(a)).toBe("");
  expect(files.get(b)).toBe(source.replace("Lunch", "Dinner"));
  files.set(b, "; external edit");
  const updated = session.snapshot().doc!;
  expect(await session.save(updated, updated.ledger, 2)).toBe(false);
  expect(files.get(b)).toBe("; external edit");
  expect(await save(next)).toBe(false);

  host.vault.create.mockRejectedValueOnce(new Error("File already exists"));
  await expect(plugin.create("B.bean", "")).rejects.toThrow("File already exists");
  expect(files.get(b)).toBe("; external edit");
});

it("reuses one right sidebar across startup, command and ribbon", async () => {
  const plugin = new AccountingPlugin({} as App, {} as PluginManifest);
  await plugin.onload();
  expect(host.registerView.mock.calls.map(([id]) => id)).toEqual(["accounting-ledger", "accounting-bookkeeping"]);
  const leaf = { setViewState: vi.fn().mockResolvedValue(undefined) };
  host.workspace.getRightLeaf.mockReturnValue(leaf);
  host.workspace.onLayoutReady.mock.calls[0][0]();
  host.addRibbonIcon.mock.calls[0][2]();
  host.addCommand.mock.calls.find(([command]) => command.id === "open-bookkeeping")![0].callback();
  await vi.waitFor(() => expect(host.workspace.revealLeaf).toHaveBeenCalledWith(leaf));
  expect(host.workspace.getRightLeaf).toHaveBeenCalledTimes(1);
  expect(leaf.setViewState).toHaveBeenCalledWith({ type: "accounting-bookkeeping", active: false });
});

it("keeps the selected ledger while reading a note and isolates other tabs and late reads", async () => {
  const plugin = new AccountingPlugin({} as App, {} as PluginManifest);
  await plugin.onload();
  const makeView = host.registerView.mock.calls[0][1];
  const a = makeView({}), b = makeView({});
  await a.onOpen();
  await b.onOpen();
  const activate = host.workspace.on.mock.calls.find(([event]) => event === "active-leaf-change")![1];
  let finish!: (text: string) => void;
  host.vault.read.mockImplementationOnce(() => new Promise<string>(resolve => { finish = resolve; })).mockResolvedValue("");
  host.workspace.getActiveViewOfType.mockReturnValue(a);
  const first = a.onLoadFile({ path: "A/2026.bean" });
  const aSession = plugin.sidebarState().selected!;
  await b.onLoadFile({ path: "B/2026.bean" });
  expect(plugin.sidebarState().selected).toBe(aSession);
  activate({ view: b });
  const bSession = plugin.sidebarState().selected!;
  bSession.setUI({ activeReport: "journal" });
  activate({ view: {} });
  await b.onUnloadFile();
  finish("");
  await first;
  expect(plugin.sidebarState().selected).toBe(bSession);
  expect(bSession.file.path).toBe("B/2026.bean");
  expect(aSession.snapshot().ui).toEqual({});
  expect(plugin.attach(bSession.file)).toBe(bSession);
  expect(bSession.snapshot().ui.activeReport).toBe("journal");
  plugin.detach(bSession);
  const stale = bSession.snapshot().doc!;
  activate({ view: a });
  expect(plugin.sidebarState().sessions).toEqual([aSession]);
  expect(await bSession.save(stale, stale.ledger, 2)).toBe(false);
  expect(host.vault.process).not.toHaveBeenCalled();
});

it("keeps the combined mobile view without registering a desktop panel", async () => {
  host.platform.isMobile = true;
  const plugin = new AccountingPlugin({} as App, {} as PluginManifest);
  await plugin.onload();
  expect(host.registerView).toHaveBeenCalledTimes(1);
  expect(host.workspace.onLayoutReady).not.toHaveBeenCalled();
  const view = host.registerView.mock.calls[0][1]({});
  await view.onOpen();
  host.vault.read.mockResolvedValue("");
  await view.onLoadFile({ path: "2026.bean" });
  expect(host.render.mock.lastCall![0].props.mode).toBe("combined");
  expect(host.workspace.getRightLeaf).not.toHaveBeenCalled();
});

it("restores a sidebar target without a report and ignores deferred state after selection", async () => {
  const plugin = new AccountingPlugin({} as App, {} as PluginManifest);
  await plugin.onload();
  const file = { path: "books/2026.bean", extension: "bean" } as TFile;
  host.vault.getFileByPath.mockReturnValueOnce(null).mockReturnValueOnce({ extension: "md" }).mockReturnValueOnce(file);
  host.vault.read.mockResolvedValue("");
  await plugin.restoreTarget("missing.bean");
  await plugin.restoreTarget("note.md");
  expect(plugin.sidebarState().selected).toBeUndefined();
  await plugin.restoreTarget(file.path);
  expect(plugin.sidebarState().selected?.file).toBe(file);
  expect(plugin.sidebarState().selected?.reports).toBe(0);
  const other = plugin.attach({ path: "other.bean" } as TFile);
  plugin.select(other);
  await plugin.restoreTarget(file.path);
  expect(plugin.sidebarState().selected).toBe(other);
  expect(host.vault.read).toHaveBeenCalledTimes(1);
});

it("validates the ledger and date in note reports", async () => {
  const { parseBlock } = await import("./ui/ReportBlock");
  expect(parseBlock("ledger: books/2026.bean\nreport: income-statement\nmonth: 2026-02")).toEqual({
    path: "books/2026.bean", report: "income-statement", month: "2026-02",
  });
  for (const invalid of ["ledger: ../2026.bean", "ledger: .obsidian/config.bean", "ledger: x.md",
    "ledger: x.bean\nmonth: 2026-13", "ledger: x.bean\nreport: unknown", "ledger: x.bean\nledger: y.bean"]) {
    expect(parseBlock(invalid)).toBeUndefined();
  }
});

it("stores receipts beside the ledger without overwriting an existing file", async () => {
  const { saveReceipt } = await import("./receipts");
  const createBinary = vi.fn(async (path: string) => ({ path }));
  const createFolder = vi.fn();
  const vault = {
    createBinary, createFolder,
    getAbstractFileByPath: (path: string) => path === "books/2026-receipts/02/2026-02-03_A_B_100.pdf" ? {} : null,
  } as unknown as App["vault"];
  const file = new File(["receipt"], "receipt.pdf", { type: "application/pdf" });
  const ledger = { path: "books/2026.beancount" } as TFile;
  const txn = {
    date: "2026-02-03", flag: "*" as const, narration: "", payee: "A/B", tags: [], links: [],
    postings: [{ account: "Expenses:Books", amount: 100, currency: "JPY" }, { account: "Assets:Cash", amount: -100, currency: "JPY" }],
  };
  expect((await saveReceipt(vault, ledger, txn, file)).path).toBe("books/2026-receipts/02/2026-02-03_A_B_100 (2).pdf");
  expect(createFolder).toHaveBeenCalledWith("books/2026-receipts/02");
  for (const [path, dir] of [
    ["books/work.beancount", "books/work-receipts"], ["books/2026.bean", "books/2026-receipts-bean"],
    ["books/2026.ledger", "books/2026-receipts-ledger"], ["2026.beancount", "2026-receipts"],
  ]) {
    expect((await saveReceipt(vault, { path } as TFile, txn, file)).path).toBe(dir + "/02/2026-02-03_A_B_100.pdf");
  }
  await expect(saveReceipt(vault, ledger, txn, new File([], "bad.pdf", { type: file.type }))).rejects.toThrow();
  expect(createBinary).toHaveBeenCalledTimes(5);
});

it("keeps an unrelated sidebar edit valid after completing or deleting a journal entry", async () => {
  let text = `2026-02-01 ! "Pending"
  Expenses:Books  100 JPY
  Assets:Cash
2026-01-01 * "Editing"
  Expenses:Books  50 JPY
  Assets:Cash
`;
  host.vault.read.mockImplementation(async () => text);
  host.vault.process.mockImplementation(async (_file, change: (source: string) => string) => { text = change(text); });
  const session = new LedgerSession({ path: "books.bean" } as TFile, 1, host.vault as unknown as App["vault"]);
  await session.refresh();
  const before = session.snapshot().doc!;
  const [pending, editing] = before.ledger.transactions;
  expect(await session.save(before, updateTransaction(before.ledger, pending.id, { flag: "*" }), 0)).toBe(true);
  const completed = session.snapshot().doc!;
  expect(completed.ledger.transactions.map(t => t.id)).toContain(editing.id);
  expect(completed.ledger.transactions.map(t => t.id)).not.toContain(pending.id);
  expect(await session.save(completed, updateTransaction(completed.ledger, editing.id, { narration: "Updated" }), 0)).toBe(true);
  expect(text).toContain('2026-02-01 * "Pending"');
  expect(text).toContain('2026-01-01 * "Updated"');

  const updated = session.snapshot().doc!;
  const [first, second] = updated.ledger.transactions;
  expect(await session.save(updated, removeTransaction(updated.ledger, first.id), 0)).toBe(true);
  expect(session.snapshot().doc!.ledger.transactions.map(t => t.id)).toEqual([second.id]);
  text += "; external modification\n";
  await session.refresh();
  expect(session.snapshot().doc!.ledger.transactions[0].id).not.toBe(second.id);
});

it("moves only newly picked files, resolves collisions and rolls back failed ledger saves", async () => {
  const { savePickedReceipt } = await import("./receipts");
  const path = "inbox/total.v1.pdf";
  const target = "books/2026-receipts/06/total.v1 (2).pdf";
  const source = { path } as TFile;
  const renameFile = vi.fn(async (file: TFile, to: string) => { file.path = to; });
  const app = {
    vault: {
      getFileByPath: (key: string) => key === source.path ? source : null,
      getAbstractFileByPath: (key: string) => key === target.replace(" (2)", "") ? {} : null,
      createFolder: vi.fn(),
    },
    fileManager: { renameFile },
  } as unknown as App;
  const save = vi.fn(async (_path: string) => true);
  const picked = { source, path, move: true };
  const book = "books/2026.beancount", date = "2026-06-12";
  expect(await savePickedReceipt(app, book, date, { ...picked, move: false }, [], save)).toBe(true);
  expect(save).toHaveBeenCalledWith(path);
  await expect(savePickedReceipt(app, book, date, { ...picked, source: { path } as TFile }, [], save)).rejects.toThrow();
  expect(renameFile).not.toHaveBeenCalled();
  save.mockResolvedValueOnce(false);
  expect(await savePickedReceipt(app, book, date, picked, [], save)).toBe(false);
  expect(save).toHaveBeenCalledWith(target);
  expect(source.path).toBe(path);
  expect(await savePickedReceipt(app, book, date, picked, [], save)).toBe(true);
  expect(source.path).toBe(target);
  expect(await savePickedReceipt(app, book, date, { ...picked, path: target }, [], save)).toBe(true);
  expect(renameFile).toHaveBeenCalledTimes(3);
});
