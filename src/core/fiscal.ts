/**
 * Fiscal year calculation and year-end carry-forward.
 */

import { LedgerData, Account, Directive, Posting, LedgerTemplate } from "../types";
import Big from "big.js";
import { amountFields } from "./amount";
import { uid, localDate } from "../format";
import {
  createEmptyLedger,
  bookHeader,
  isHousehold,
  exactBalances,
  getAccountType,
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

function yearFromPath(path: string) {
  const year = /(?:^|\/)(\d{4})\.(?:beancount|bean|ledger)$/i.exec(path);
  return year ? Number(year[1]) : undefined;
}

export function defaultTemplate(currency: string): LedgerTemplate {
  return currency === "JPY" ? "japan_sole_proprietor" : "default";
}

export function createFiscalLedger(path: string, startMonth: number, currency: string, template = defaultTemplate(currency)) {
  const year = yearFromPath(path) ?? getFiscalYear(localDate(), startMonth);
  const { start } = getFiscalYearRange(year, startMonth);
  return createEmptyLedger(currency, template, start);
}

export function getLedgerYear(name: string, ledger: LedgerData, startMonth: number) {
  const year = yearFromPath(name);
  if (year !== undefined) return year;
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
export function getFiscalYearFileName(year: number, directory: string, template?: LedgerTemplate): string {
  if (template === "household") directory = directory ? directory + "/household" : "household";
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
  const source = refreshErrors(oldLedger);
  if (source.errors.length) throw new Error(source.errors[0].message);
  const { start } = getFiscalYearRange(newYear, startMonth);
  const end = getFiscalYearRange(newYear - 1, startMonth).end;
  const balances = exactBalances(source, end);
  const retained = "Equity:RetainedEarnings";
  const nonzero = new Set<string>();
  for (const [account, units] of balances) {
    if ([...units.values()].some(v => !v.eq(0))) nonzero.add(account);
  }
  const accounts: Account[] = oldLedger.accounts
    .filter(a => !a.closeDate || a.closeDate >= start || nonzero.has(a.name))
    .map(a => ({
      ...a,
      openDate: a.openDate > start ? a.openDate : start,
      closeDate: a.closeDate && a.closeDate >= start ? a.closeDate : undefined,
    }));
  const openings = new Map<string, Posting[]>();
  const earnings = new Map<string, Big>();
  for (const [account, units] of balances) {
    const type = getAccountType(account);
    for (const [unit, amount] of units) {
      if (amount.eq(0)) continue;
      if (type === "Income" || type === "Expenses" || account === retained) {
        earnings.set(unit, amount.plus(earnings.get(unit) ?? 0));
      } else {
        const postings = openings.get(unit) ?? [];
        postings.push({ account, ...amountFields(amount), currency: unit });
        openings.set(unit, postings);
      }
    }
  }
  for (const [unit, amount] of earnings) {
    if (amount.eq(0)) continue;
    let account = accounts.find(a => a.name === retained);
    if (!account) {
      account = { name: retained, type: "Equity", currencies: [], openDate: start };
      accounts.push(account);
    }
    if (account.currencies.length && !account.currencies.includes(unit)) {
      account.currencies = [...account.currencies, unit];
    }
    const postings = openings.get(unit) ?? [];
    postings.push({ account: retained, ...amountFields(amount), currency: unit });
    openings.set(unit, postings);
  }
  const directives: Directive[] = [
    ...bookHeader(currency, isHousehold(oldLedger)),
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
  const next = refreshErrors({
    directives,
    options: { operating_currency: currency },
    accounts,
    transactions,
    errors: [],
  });
  if (next.errors.length) throw new Error(next.errors[0].message);
  return next;
}
