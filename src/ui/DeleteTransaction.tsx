import * as React from "preact/compat";
import { removeTransaction } from "../core/ledger";
import { getTxnMeta } from "../core/metadata";
import { householdPath, mirrorId } from "../core/shared-expense";
import { formatNum } from "../format";
import { t, tAccount, tFormat } from "../i18n";
import { dateFormatter, type LedgerStore, useStore } from "../store";
import type { Transaction } from "../types";
import { Icon } from "./Icon";
import { notifyError } from "./notice";

export type DeleteContext = Pick<LedgerStore, "ledger" | "path" | "settings" | "confirm" | "saveLedger">;

export async function deleteTransaction(store: DeleteContext, txn: Transaction): Promise<boolean> {
  if (txn.generatedPad || mirrorId(txn) || !store.ledger.transactions.includes(txn)) return false;
  const linked = householdPath(txn);
  // Describe the saved transaction, even when the form has unsaved changes.
  const message = [
    linked ? tFormat("split.delete", store.path, linked) : tFormat("txn.deleteConfirm", store.path),
    "",
    [dateFormatter(store.settings.dateFormat)(txn.date), txn.payee, txn.narration].filter(Boolean).join(" · "),
    ...txn.postings.map(p => p.amount === null ? tAccount(p.account) :
      `${tAccount(p.account)}   ${p.exactAmount ?? formatNum(p.amount, store.settings.decimalPlaces)} ${p.currency}`),
  ];
  if (getTxnMeta(txn.metadata, "document")) message.push("", t("txn.keepAttachment"));
  if (!await store.confirm(message.join("\n"), "delete")) return false;
  return store.saveLedger(removeTransaction(store.ledger, txn.id), linked ? { before: txn } : undefined);
}

export function DeleteTransaction({ txn, editor }: {
  txn: Transaction;
  editor?: { saving: boolean; setSaving(value: boolean): void };
}) {
  const store = useStore();
  const [busy, setBusy] = React.useState(false);
  async function remove() {
    setBusy(true);
    editor?.setSaving(true);
    try {
      await deleteTransaction(store, txn);
    } finally {
      setBusy(false);
      editor?.setSaving(false);
    }
  }
  return <button type="button" className={`accounting-btn-danger ${editor ? "accounting-link" : "accounting-icon-btn"}`}
    aria-label={t("txn.delete")} title={t("txn.delete")}
    disabled={busy || editor?.saving || txn.generatedPad || !!mirrorId(txn)}
    onClick={() => void remove().catch(notifyError)}>
    <Icon name="delete" />{editor && t("delete")}
  </button>;
}
