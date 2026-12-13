import { normalizePath, type TFile, type Vault } from "obsidian";
import { t } from "./i18n";
import type { Transaction } from "./types";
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

export async function saveReceipt(vault: Vault, ledger: TFile, txn: Omit<Transaction, "id">, file: File) {
  const ext = formats.get(file.type);
  if (!ext || !file.size || file.size > 10 * 1024 * 1024 || !/^\d{4}-\d\d-\d\d$/.test(txn.date)) throw new Error(t("ai.fileError"));
  const folder = ledger.path.split("/").slice(0, -1).concat("receipts", txn.date.slice(0, 4), txn.date.slice(5, 7)).join("/");
  const label = Array.from((txn.payee || txn.narration || "receipt").replace(/[\\/:*?"<>|#^[\]\s]/g, "_")).slice(0, 36).join("");
  const amount = autoBalance({ ...txn, id: "" }).postings.reduce((total, p) =>
    decimalAmount(p).gt(0) ? total.plus(decimalAmount(p)) : total, decimalAmount({ amount: 0 }));
  const base = normalizePath(folder + "/" + txn.date + "_" + label + "_" + amount.toFixed().slice(0, 36));
  if (!vault.getAbstractFileByPath(folder)) {
    try { await vault.createFolder(folder); }
    catch (error) { if (!vault.getFolderByPath(folder)) throw error; }
  }
  let path = base + "." + ext;
  for (let i = 2; vault.getAbstractFileByPath(path); i++) path = base + " (" + i + ")." + ext;
  return vault.createBinary(path, await file.arrayBuffer());
}
