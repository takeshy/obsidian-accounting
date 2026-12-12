import { expect, it, vi } from "vitest";
import type { App, PluginManifest, TFile } from "obsidian";
import type { LedgerData } from "./types";
import { updateTransaction } from "./core/ledger";
import AccountingPlugin from "./main";

const host = vi.hoisted(() => ({
  registerView: vi.fn(),
  render: vi.fn(),
  notice: vi.fn(),
  vault: { read: vi.fn(), process: vi.fn(), on: vi.fn(), create: vi.fn(), getAbstractFileByPath: vi.fn() },
}));

vi.mock("preact/compat/client", () => ({
  createRoot: () => ({ render: host.render, unmount: vi.fn() }),
}));
vi.mock("obsidian", () => ({
  Plugin: class {
    app = { vault: host.vault, workspace: { on: vi.fn(), trigger: vi.fn() } };
    registerView = host.registerView;
    loadData = async () => ({});
    registerExtensions() {}
    addCommand() {}
    addRibbonIcon() {}
    registerEvent() {}
    addSettingTab() {}
  },
  FileView: class {
    app = { vault: host.vault };
    contentEl = { addClass: vi.fn() };
    registerEvent() {}
  },
  getLanguage: () => "en", normalizePath: (path: string) => path,
  FuzzySuggestModal: class {}, PluginSettingTab: class {}, Modal: class {},
  TFile: class {}, TFolder: class {}, Notice: class { constructor(message: string) { host.notice(message); } },
}));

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
  const props = () => host.render.mock.lastCall![0].props as {
    file: TFile; doc: { ledger: LedgerData }; save(next: LedgerData): Promise<boolean>;
  };
  expect(props().file).toBe(b);
  const { doc, save } = props();
  const next = updateTransaction(doc.ledger, doc.ledger.transactions[0].id, { narration: "Dinner" });
  expect(await save(next)).toBe(true);
  expect(files.get(a)).toBe("");
  expect(files.get(b)).toBe(source.replace("Lunch", "Dinner"));
  files.set(b, "; external edit");
  expect(await props().save(props().doc.ledger)).toBe(false);
  expect(files.get(b)).toBe("; external edit");
  expect(await save(next)).toBe(false);

  host.vault.create.mockRejectedValueOnce(new Error("File already exists"));
  await expect(plugin.create("B.bean", "")).rejects.toThrow("File already exists");
  expect(files.get(b)).toBe("; external edit");
});
