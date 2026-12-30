import { normalizePath, type App, type TFile, type Vault } from "obsidian";
import { t, tFormat } from "./i18n";
import type { Transaction } from "./types";
import { getTxnMeta } from "./core/metadata";
import { autoBalance } from "./core/ledger";
import { decimalAmount } from "./core/amount";

export const formats = new Map([
  ["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"], ["application/pdf", "pdf"],
]);

export function receiptMime(extension: string) {
  const ext = extension.toLowerCase();
  return [...formats].find(([, value]) => value === (ext === "jpeg" ? "jpg" : ext))?.[0];
}

export async function loadReceipt(vault: Vault, file: TFile) {
  const type = receiptMime(file.extension);
  if (!type || !file.stat.size || file.stat.size > 10 * 1024 * 1024) throw new Error(t("ai.fileError"));
  return new File([await vault.readBinary(file)], file.name, { type });
}

export function receiptExtension(file: File) {
  const ext = formats.get(file.type);
  if (!ext || !file.size || file.size > 10 * 1024 * 1024) throw new Error(t("ai.fileError"));
  return ext;
}

function receiptFolder(ledger: string, date: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) throw new Error(t("txn.invalid"));
  // Distinguish e.g. 2026.bean and 2026.beancount in the same directory.
  const directory = ledger.replace(/\.(beancount|bean|ledger)$/i, (_, ext: string) =>
    ext.toLowerCase() === "beancount" ? "-receipts" : "-receipts-" + ext.toLowerCase());
  return directory + "/" + date.slice(5, 7);
}

async function ensureFolder(vault: Vault, folder: string) {
  if (!vault.getAbstractFileByPath(folder)) {
    try { await vault.createFolder(folder); }
    catch (error) { if (!vault.getFolderByPath(folder)) throw error; }
  }
}

export async function saveReceipt(vault: Vault, ledger: TFile, txn: Omit<Transaction, "id">, file: File) {
  const ext = receiptExtension(file);
  const folder = receiptFolder(ledger.path, txn.date);
  const label = Array.from((txn.payee || txn.narration || "receipt").replace(/[\\/:*?"<>|#^[\]\s]/g, "_")).slice(0, 36).join("");
  const amount = autoBalance({ ...txn, id: "" }).postings.reduce((total, p) =>
    decimalAmount(p).gt(0) ? total.plus(decimalAmount(p)) : total, decimalAmount({ amount: 0 }));
  const base = normalizePath(folder + "/" + txn.date + "_" + label + "_" + amount.toFixed().slice(0, 36));
  await ensureFolder(vault, folder);
  let path = base + "." + ext;
  for (let i = 2; vault.getAbstractFileByPath(path); i++) path = base + " (" + i + ")." + ext;
  return vault.createBinary(path, await file.arrayBuffer());
}

export interface PickedReceipt {
  source: TFile;
  path: string;
  move: boolean;
}

export type Attachment = string | File | PickedReceipt;

/** Check linked receipts in this ledger only. A size match alone is never a duplicate. */
export async function receiptDuplicate(vault: Vault, rows: Transaction[], attachment: Attachment,
  editingId: string | null = null, signal?: AbortSignal): Promise<Transaction | undefined> {
  if (!attachment) return;
  const path = typeof attachment === "string" ? attachment : "move" in attachment ? attachment.path : "";
  const documents = new Map<string, Transaction>();
  for (const txn of rows) {
    if (txn.id === editingId || txn.generatedPad) continue;
    const linked = getTxnMeta(txn.metadata, "document");
    if (!linked || !receiptMime(linked.split(".").pop() ?? "")) continue;
    if (linked === path) return txn;
    documents.set(linked, txn);
  }
  if (!documents.size) return;
  const file = typeof attachment === "string" || "move" in attachment ? undefined : attachment;
  const source = path ? vault.getFileByPath(path) : null;
  const size = file?.size ?? source?.stat.size;
  if (!size || size > 10 * 1024 * 1024 || (source && !receiptMime(source.extension))) return;
  let incoming: Uint8Array | undefined;
  for (const [name, txn] of documents) {
    signal?.throwIfAborted();
    const existing = vault.getFileByPath(name);
    if (!existing || existing.stat.size !== size) continue;
    incoming ??= new Uint8Array(await (file ? file.arrayBuffer() : vault.readBinary(source!)));
    let other: Uint8Array;
    try { other = new Uint8Array(await vault.readBinary(existing)); }
    catch { continue; } // An unavailable historical attachment must not block a new receipt.
    if (incoming.length === other.length && incoming.every((byte, i) => byte === other[i])) return txn;
  }
}

export function duplicateReceiptMessage(txn: Transaction, action: "send" | "save") {
  return tFormat(action === "send" ? "receipt.duplicateSend" : "receipt.duplicateSave",
    txn.date, txn.payee || txn.narration, getTxnMeta(txn.metadata, "document"));
}

// A picked file is only moved once the entry passes validation. Existing
// document metadata and device uploads follow their own save paths.
export async function savePickedReceipt(
  app: App, ledger: string, date: string, picked: PickedReceipt,
  others: Transaction[], save: (path: string) => Promise<boolean>,
) {
  const { source, path } = picked;
  const { vault, fileManager } = app;
  if (vault.getFileByPath(path) !== source) throw new Error(t("receipt.missing"));
  if (!picked.move) return save(path);
  if (/\.(beancount|bean|ledger)$/i.test(path)) throw new Error(t("attachment.protected"));
  const folder = receiptFolder(ledger, date);
  const name = path.slice(path.lastIndexOf("/") + 1);
  let target = folder + "/" + name;
  if (target === path) return save(path);
  if (others.some(txn => getTxnMeta(txn.metadata, "document") === path)) {
    throw new Error(t("attachment.shared"));
  }
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";
  await ensureFolder(vault, folder);
  for (let i = 2; vault.getAbstractFileByPath(target); i++) target = folder + "/" + base + " (" + i + ")" + ext;
  if (vault.getFileByPath(path) !== source) throw new Error(t("receipt.missing"));
  await fileManager.renameFile(source, target);
  const restore = async () => {
    try {
      if (vault.getFileByPath(target) !== source || vault.getAbstractFileByPath(path)) throw new Error();
      await fileManager.renameFile(source, path);
    } catch {
      throw new Error(tFormat("attachment.restoreFailed", target));
    }
  };
  try {
    if (await save(target)) return true;
  } catch (error) {
    await restore();
    throw error;
  }
  await restore();
  return false;
}
