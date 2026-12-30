import { beforeEach, expect, it, vi } from "vitest";
import type { App, PluginManifest, TFile } from "obsidian";
import { LedgerSession } from "./session";
import { addTransaction, removeTransaction, updateTransaction } from "./core/ledger";
import { allocateExpense, mirrorId, readSplit, splitId } from "./core/shared-expense";
import { createFiscalLedger } from "./core/fiscal";
import { format } from "./core/formatter";
import { parse } from "./core/parser";
import { deleteTransaction, type DeleteContext } from "./ui/DeleteTransaction";
import { DEFAULT_SETTINGS } from "./types";
import AccountingPlugin from "./main";

const host = vi.hoisted(() => ({
  platform: { isMobile: false },
  workspace: {
    on: vi.fn(), trigger: vi.fn(), onLayoutReady: vi.fn(), getActiveViewOfType: vi.fn(),
    getLeavesOfType: vi.fn(), getRightLeaf: vi.fn(), revealLeaf: vi.fn(),
    layoutReady: false, requestSaveLayout: vi.fn(), setActiveLeaf: vi.fn(),
    rightSplit: { collapse: vi.fn() },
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
    addAction = vi.fn();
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
  host.workspace.layoutReady = false;
  host.workspace.getLeavesOfType.mockReturnValue([]);
  host.workspace.getRightLeaf.mockReset();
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

async function pairedBooks() {
  const plugin = new AccountingPlugin({} as App, {} as PluginManifest);
  await plugin.onload();
  const file = (path: string) => ({ path, name: "2026.bean", extension: "bean" } as TFile);
  const business = file("books/2026.bean"), home = file("home/2026.bean");
  const files = new Map([
    [business, format(createFiscalLedger(business.path, 1, "JPY"))],
    [home, format(createFiscalLedger(home.path, 1, "JPY", "household")) + "; keep this comment\n"],
  ]);
  host.vault.getFileByPath.mockImplementation(path => path === home.path ? home : null);
  host.vault.read.mockImplementation(async file => files.get(file));
  host.vault.process.mockImplementation(async (file: TFile, change: (old: string) => string) =>
    files.set(file, change(files.get(file)!)));
  const session = plugin.attach(business);
  await session.refresh();
  const initial = session.snapshot().doc!;
  const after = allocateExpense({ date: "2026-01-01", narration: "Electricity", flag: "!", tags: [], links: [], postings: [] },
    { expense: "Expenses:Utilities", total: "10001", percent: "40", basis: "", personal: false, payment: "Assets:Cash",
      household: home.path, category: "Expenses:Utilities" });
  const save = () => plugin.saveBook(session, initial, addTransaction(initial.ledger, after), { after });
  return { plugin, business, home, files, session, save, after };
}

it("writes, confirms and deletes a split with an open household tab and preserves its UI", async () => {
  const { plugin, session, home, save, after, files } = await pairedBooks();
  const other = plugin.attach(home);
  await other.refresh();
  other.setUI({ filterQuery: "taxi" });
  const initial = files.get(home);
  expect(await save()).toBe(true);
  expect(mirrorId(other.snapshot().doc!.ledger.transactions[0])).toBe(splitId(after));
  expect(other.snapshot().ui.filterQuery).toBe("taxi");
  const doc = session.snapshot().doc!;
  const [before] = doc.ledger.transactions;
  expect(await plugin.saveBook(session, doc, updateTransaction(doc.ledger, before.id, { flag: "*" }),
    { before, after: { ...before, flag: "*" } })).toBe(true);
  expect(parse(files.get(home)!).transactions.map(txn => txn.flag)).toEqual(["*"]);
  const current = session.snapshot().doc!;
  const [txn] = current.ledger.transactions;
  expect(await plugin.saveBook(session, current, removeTransaction(current.ledger, txn.id), { before: txn })).toBe(true);
  expect(files.get(home)).toEqual(initial);
});

it("confirms the saved transaction and path before deleting just that business entry", async () => {
  const { plugin, session, business, home, files } = await pairedBooks();
  const before = files.get(business)!;
  const untouched = files.get(home);
  files.set(business, before + '2026-02-01 * "Cafe" "Lunch"\n  document: "receipts/lunch.pdf"\n  Expenses:Supplies  1200 JPY\n  Assets:Cash  -1200 JPY\n');
  await session.refresh();
  const doc = session.snapshot().doc!;
  const [txn] = doc.ledger.transactions;
  const confirm = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
  const store: DeleteContext = {
    ledger: doc.ledger, path: business.path, settings: DEFAULT_SETTINGS, confirm,
    saveLedger: (next, change) => plugin.saveBook(session, doc, next, change),
  };
  expect(await deleteTransaction(store, txn)).toBe(false);
  const [message, action] = confirm.mock.calls[0];
  expect(action).toBe("delete");
  for (const text of [business.path, "2026-02-01", "Cafe", "Lunch", "1,200 JPY", "attached file"]) {
    expect(message).toContain(text);
  }
  expect(host.vault.process).not.toHaveBeenCalled();
  expect(await deleteTransaction(store, txn)).toBe(true);
  expect(files.get(business)).toBe(before);
  expect(files.get(home)).toBe(untouched);
  expect(host.vault.process).toHaveBeenCalledTimes(1);
});

it("names both ledgers for a linked deletion and rejects household mirrors and generated rows", async () => {
  const { plugin, business, home, session, save, files } = await pairedBooks();
  const original = new Map(files);
  expect(await save()).toBe(true);
  const doc = session.snapshot().doc!;
  const [txn] = doc.ledger.transactions;
  const confirm = vi.fn().mockResolvedValue(true);
  const store: DeleteContext = {
    ledger: doc.ledger, path: business.path, settings: DEFAULT_SETTINGS, confirm,
    saveLedger: (next, change) => plugin.saveBook(session, doc, next, change),
  };
  const household = parse(files.get(home)!);
  expect(await deleteTransaction({ ...store, ledger: household }, household.transactions[0])).toBe(false);
  const pad = { ...txn, generatedPad: true };
  expect(await deleteTransaction({ ...store, ledger: { ...doc.ledger, transactions: [pad] } }, pad)).toBe(false);
  expect(confirm).not.toHaveBeenCalled();
  expect(await deleteTransaction(store, txn)).toBe(true);
  expect(confirm.mock.calls[0][0]).toContain(business.path);
  expect(confirm.mock.calls[0][0]).toContain(home.path);
  expect(files).toEqual(original);
});

it("can relink a moved household file only if the original counterpart is there", async () => {
  const { plugin, session, home, save, files } = await pairedBooks();
  expect(await save()).toBe(true);
  const doc = session.snapshot().doc!;
  const [before] = doc.ledger.transactions;
  const moved = { ...home, path: "moved/2026.bean" } as TFile;
  host.vault.getFileByPath.mockImplementation(path => path === moved.path ? moved : null);
  const after = allocateExpense(before, { ...readSplit(before)!, household: moved.path, percent: "20" });
  const relink = () => plugin.saveBook(session, doc, updateTransaction(doc.ledger, before.id, after), { before, after });
  files.set(moved, format(createFiscalLedger(moved.path, 1, "JPY", "household")));
  expect(await relink()).toBe(false);
  files.set(moved, files.get(home)!);
  expect(await relink()).toBe(true);
  expect(parse(files.get(moved)!).transactions[0].postings[0].amount).toBe(8001);
});

it("rolls the household file back after an external business edit without publishing a partial update", async () => {
  const { plugin, business, home, files, save } = await pairedBooks();
  const other = plugin.attach(home);
  await other.refresh();
  const previous = other.snapshot().doc;
  files.set(business, "; external change");
  expect(await save()).toBe(false);
  expect(files.get(business)).toBe("; external change");
  expect(files.get(home)).toBe(previous!.text);
  expect(other.snapshot().doc).toBe(previous);
});

it("never rolls back over an intervening household edit and warns with the affected path", async () => {
  const { home, files, save } = await pairedBooks();
  host.vault.process.mockImplementationOnce(async (file: TFile, change: (old: string) => string) =>
    files.set(file, change(files.get(file)!))).mockImplementationOnce(async () => {
    files.set(home, "; concurrent change");
    throw new Error("Write failed");
  });
  expect(await save()).toBe(false);
  expect(files.get(home)).toBe("; concurrent change");
  expect(host.notice).toHaveBeenCalledWith(expect.stringContaining(home.path));
});

it("rejects stale or incompatible household targets before writing to the business ledger", async () => {
  const { plugin, business, home, files, save } = await pairedBooks();
  const other = plugin.attach(home);
  await other.refresh();
  const initial = files.get(business);
  files.set(home, "; unrelated file");
  expect(await save()).toBe(false);
  expect(files.get(home)).toBe("; unrelated file");
  await other.refresh();
  expect(await save()).toBe(false);
  expect(files.get(business)).toBe(initial);
});

it.each([false, true])("reuses one right sidebar across startup, command and ribbon (mobile %s)", async mobile => {
  host.platform.isMobile = mobile;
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

it.each([false, true])("keeps the selected ledger while reading a note and isolates other tabs and late reads (mobile %s)", async mobile => {
  host.platform.isMobile = mobile;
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

it("uses the native mobile drawer without obscuring reports or resetting their filters", async () => {
  host.platform.isMobile = true;
  host.workspace.layoutReady = true;
  const plugin = new AccountingPlugin({} as App, {} as PluginManifest);
  await plugin.onload();
  const view = host.registerView.mock.calls[0][1]({});
  const file = { path: "2026.bean" } as TFile;
  const report = { view, getViewState: () => ({ state: { file: file.path } }) };
  const drawer = { view: {} };
  host.workspace.getActiveViewOfType.mockReturnValue(view);
  host.workspace.getLeavesOfType.mockImplementation(type => type === "accounting-ledger" ? [report] : [drawer]);
  await view.onOpen();
  host.vault.read.mockResolvedValue("");
  await view.onLoadFile(file);
  const { session, mode } = host.render.mock.lastCall![0].props;
  expect(mode).toBe("report");
  expect(plugin.sidebarState().selected).toBe(session);
  expect(host.workspace.revealLeaf).not.toHaveBeenCalled();
  session.setUI({ activeReport: "journal", filterQuery: "Lunch" });
  view.addAction.mock.calls[0][2]();
  await vi.waitFor(() => expect(host.workspace.revealLeaf).toHaveBeenCalledWith(drawer));
  await plugin.open(file);
  expect(host.workspace.revealLeaf).toHaveBeenLastCalledWith(report);
  expect(host.workspace.rightSplit.collapse).toHaveBeenCalledTimes(1);
  expect(host.workspace.getRightLeaf).not.toHaveBeenCalled();
  expect(session.snapshot().ui).toEqual({ activeReport: "journal", filterQuery: "Lunch" });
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

it("checks only attached receipts, matching renamed copies by bytes and excluding the editing row", async () => {
  const { receiptDuplicate } = await import("./receipts");
  const rows = parse('2026-02-03 * "Store"\n  document: "old.png"\n  Expenses:Food  300 JPY\n  Assets:Cash\n').transactions;
  const bytes = new TextEncoder().encode("image").buffer;
  const source = { path: "old.png", extension: "png", stat: { size: 5 } };
  const copy = { ...source, path: "copied.png" };
  const read = vi.fn(async () => bytes);
  const vault = {
    getFileByPath: (path: string) => path === source.path ? source : path === copy.path ? copy : null,
    readBinary: read,
  } as unknown as App["vault"];
  const upload = (text: string) => new File([text], "renamed.png", { type: "image/png" });
  expect(await receiptDuplicate(vault, rows, "old.png")).toBe(rows[0]);
  expect(await receiptDuplicate(vault, rows, "old.png", rows[0].id)).toBeUndefined();
  expect(await receiptDuplicate(vault, rows, upload("longer"))).toBeUndefined();
  expect(await receiptDuplicate(vault, [], upload("image"))).toBeUndefined();
  expect(read).not.toHaveBeenCalled();
  expect(await receiptDuplicate(vault, rows, upload("other"))).toBeUndefined();
  expect(await receiptDuplicate(vault, rows, upload("image"))).toBe(rows[0]);
  expect(await receiptDuplicate(vault, rows, { source: copy as TFile, path: copy.path, move: false })).toBe(rows[0]);
  expect(await receiptDuplicate(vault, rows, copy.path)).toBe(rows[0]);
  read.mockRejectedValueOnce(new Error("unavailable"));
  expect(await receiptDuplicate(vault, rows, upload("image"))).toBeUndefined();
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
