/**
 * Fiscal year calculation and year-end carry-forward.
 */

import { LedgerData, Account, Directive, Posting } from "../types";
import { uid, localDate } from "../format";
import {
  calculateBalances,
  getBalancesByType,
  refreshErrors,
} from "./ledger";

/** Get the fiscal year for a given date */
export function getFiscalYear(date: string, startMonth: number): number {
  const d = new Date(date);
  const month = d.getUTCMonth() + 1; // 1-12
  const year = d.getUTCFullYear();
  // If before the start month, it belongs to the previous fiscal year
  return month < startMonth ? year - 1 : year;
}

export function getLedgerYear(name: string, ledger: LedgerData, startMonth: number) {
  const year = /^(\d{4})\.(?:beancount|bean|ledger)$/i.exec(name);
  if (year) return Number(year[1]);
  const last = ledger.transactions.reduce((date, txn) => txn.date > date ? txn.date : date, "");
  return getFiscalYear(last || localDate(), startMonth);
}

/** Get the date range for a fiscal year */
export function getFiscalYearRange(
  year: number,
  startMonth: number
): { start: string; end: string } {
  const sm = String(startMonth).padStart(2, "0");
  const start = `${year}-${sm}-01`;

  // End is the last day of the month before startMonth in the next year
  // (or same year if startMonth is 1)
  let endYear = startMonth === 1 ? year : year + 1;
  let endMonth = startMonth === 1 ? 12 : startMonth - 1;
  const lastDay = new Date(endYear, endMonth, 0).getDate();
  const em = String(endMonth).padStart(2, "0");
  const end = `${endYear}-${em}-${String(lastDay).padStart(2, "0")}`;

  return { start, end };
}

/** Get the file name for a fiscal year */
export function getFiscalYearFileName(year: number, directory: string): string {
  return directory ? `${directory}/${year}.beancount` : `${year}.beancount`;
}

/**
 * Carry forward balances from old ledger to create a new fiscal year ledger.
 *
 * - Assets/Liabilities/Equity balances are carried forward as opening entries
 * - Income/Expenses are closed (net income transferred to Equity:RetainedEarnings)
 */
export function carryForward(
  oldLedger: LedgerData,
  newYear: number,
  startMonth: number,
  currency: string
): LedgerData {
  const { start } = getFiscalYearRange(newYear, startMonth);
  const end = getFiscalYearRange(newYear - 1, startMonth).end;
  const balances = calculateBalances(oldLedger, end);
  const byType = getBalancesByType(balances);
  const retained = "Equity:RetainedEarnings";
  const nonzero = new Set(balances.filter(b => Object.values(b.balances).some(v => v !== 0)).map(b => b.account));
  const accounts: Account[] = oldLedger.accounts
    .filter(a => !a.closeDate || a.closeDate >= start || nonzero.has(a.name))
    .map(a => ({
      ...a,
      openDate: a.openDate > start ? a.openDate : start,
      closeDate: a.closeDate && a.closeDate >= start ? a.closeDate : undefined,
    }));
  const openings = new Map<string, Posting[]>();
  const earnings = new Map<string, number>();
  for (const type of ["Assets", "Liabilities", "Equity", "Income", "Expenses"] as const) {
    for (const balance of byType[type]) {
      for (const [unit, amount] of Object.entries(balance.balances)) {
        if (!amount) continue;
        if (type === "Income" || type === "Expenses" || balance.account === retained) {
          earnings.set(unit, (earnings.get(unit) ?? 0) + amount);
        } else {
          const postings = openings.get(unit) ?? [];
          postings.push({ account: balance.account, amount, currency: unit });
          openings.set(unit, postings);
        }
      }
    }
  }
  for (const [unit, amount] of earnings) {
    if (!amount) continue;
    let account = accounts.find(a => a.name === retained);
    if (!account) {
      account = { name: retained, type: "Equity", currencies: [], openDate: start };
      accounts.push(account);
    }
    if (account.currencies.length && !account.currencies.includes(unit)) {
      account.currencies = [...account.currencies, unit];
    }
    const postings = openings.get(unit) ?? [];
    postings.push({ account: retained, amount, currency: unit });
    openings.set(unit, postings);
  }
  const directives: Directive[] = [
    { type: "option", key: "operating_currency", value: currency },
    ...accounts.map((a): Directive => ({ type: "open", date: a.openDate, account: a.name, currencies: a.currencies })),
  ];
  for (const a of accounts) {
    if (a.closeDate) directives.push({ type: "close", date: a.closeDate, account: a.name });
  }
  const transactions: LedgerData["transactions"] = [];
  for (const postings of openings.values()) {
    const txn = {
      id: uid(), date: start, flag: "*" as const, narration: "Opening balances",
      postings, tags: ["carry-forward"], links: [],
    };
    transactions.push(txn);
    directives.push({ type: "transaction", data: txn });
  }
  return refreshErrors({
    directives,
    options: { operating_currency: currency },
    accounts,
    transactions,
    errors: [],
  });
}
