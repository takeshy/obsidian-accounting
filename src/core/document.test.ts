import { expect, it } from "vitest";
import { readLedger, writeLedger } from "./document";
import { addTransaction, updateTransaction, removeTransaction } from "./ledger";
const source = '; original\r\nplugin "custom"\r\n\r\n2025-05-01 * "Coffee"\r\n  Expenses:Food  4.50 USD\r\n  Assets:Cash  -4.50 USD\r\n';
it("appends and edits without rewriting unrelated source or rounding cents", () => {
  const doc = readLedger(source);
  const txn = doc.ledger.transactions[0];
  const added = addTransaction(doc.ledger, { ...txn, narration: "Lunch" });
  expect(writeLedger(doc, added, 0)).toContain(source + '2025-05-01 * "Lunch"\r\n  Expenses:Food  4.5 USD');
  expect(writeLedger(doc, updateTransaction(doc.ledger, txn.id, { narration: "Tea" }), 0)).toContain('plugin "custom"\r\n\r\n2025-05-01 * "Tea"');
  expect(writeLedger(doc, removeTransaction(doc.ledger, txn.id), 0)).toBe(source.slice(0, source.indexOf("2025")));
});
it("preserves a receipt comment when editing an annotated transaction", () => {
  const annotated = source.replace("  Expenses", "  ; receipt\r\n  Expenses");
  const doc = readLedger(annotated);
  const next = updateTransaction(doc.ledger, doc.ledger.transactions[0].id, { narration: "Tea" });
  expect(writeLedger(doc, next, 2)).toBe(annotated.replace('"Coffee"', '"Tea"'));
});

it("refuses a destructive rewrite of a transaction with unsupported cost syntax", () => {
  const doc = readLedger(source.replace("4.50 USD", "4.50 USD {100 JPY}"));
  expect(() => writeLedger(doc, updateTransaction(doc.ledger, doc.ledger.transactions[0].id, { narration: "Tea" }), 0)).toThrow(/source file/);
});

it("reopens edited narrations containing quotation marks", () => {
  const doc = readLedger(source);
  const narration = 'Lunch at "Central"';
  const edited = updateTransaction(doc.ledger, doc.ledger.transactions[0].id, { narration });
  expect(readLedger(writeLedger(doc, edited, 0)).ledger.transactions[0].narration).toBe(narration);
});

it("keeps synthesized pad postings out of the Vault file on save", () => {
  const text = [
    "2026-01-01 open Assets:現金 JPY", "2026-01-01 open Equity:Capital JPY",
    "2026-01-01 pad Assets:現金 Equity:Capital", "2026-01-02 balance Assets:現金 100 JPY",
  ].join("\n");
  const doc = readLedger(text);
  expect(doc.ledger.transactions).toHaveLength(1);
  const written = writeLedger(doc, doc.ledger, 0);
  expect(written).toBe(text);
  expect(readLedger(written).ledger.transactions[0].postings[0].amount).toBe(100);
});
