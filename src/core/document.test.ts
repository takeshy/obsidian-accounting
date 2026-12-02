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
it("refuses a destructive rewrite of an annotated transaction", () => {
  const doc = readLedger(source.replace("  Expenses", "  ; receipt\r\n  Expenses"));
  expect(() => writeLedger(doc, updateTransaction(doc.ledger, doc.ledger.transactions[0].id, { narration: "Tea" }), 0)).toThrow(/source file/);
});

it("reopens edited narrations containing quotation marks", () => {
  const doc = readLedger(source);
  const narration = 'Lunch at "Central"';
  const edited = updateTransaction(doc.ledger, doc.ledger.transactions[0].id, { narration });
  expect(readLedger(writeLedger(doc, edited, 0)).ledger.transactions[0].narration).toBe(narration);
});
