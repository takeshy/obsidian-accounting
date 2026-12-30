import * as React from "preact/compat";
import { createRoot } from "preact/compat/client";
import { MarkdownRenderChild, type Vault } from "obsidian";
import { getLanguage, t } from "../i18n";
import { isHousehold } from "../core/ledger";
import { generateBalanceSheet, generateIncomeStatement, generateTrialBalance } from "../core/reports";
import { monthRange } from "../core/workflows";
import { localDate } from "../format";
import type { AccountingSettings } from "../types";
import { BalanceSheetView, IncomeStatementView, TrialBalanceView } from "./MainView";
import { DashboardView } from "./DashboardView";
import { useLedgerFile } from "./useLedgerFile";

const reports = new Map([
  ["income-statement", "report.incomeStatement"], ["balance-sheet", "report.balanceSheet"],
  ["trial-balance", "report.trialBalance"], ["dashboard", "report.dashboard"],
]);

export function parseBlock(source: string) {
  const values = new Map<string, string>();
  for (const line of source.split("\n")) {
    if (!line.trim()) continue;
    const match = /^(ledger|month|report):\s*(.+)$/.exec(line.trim());
    if (!match || values.has(match[1])) return;
    values.set(match[1], match[2].trim());
  }
  const path = values.get("ledger") ?? "";
  const report = values.get("report") ?? "income-statement";
  const month = values.get("month") ?? localDate().slice(0, 7);
  if (!reports.has(report) || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month) ||
    !/\.(beancount|bean|ledger)$/i.test(path) || path.includes("\\") || path.split("/").some(part => !part || part.startsWith("."))) return;
  return { path, report, month };
}

type Snapshot = () => { accountingSettings: AccountingSettings };
type Subscribe = (callback: () => void) => () => void;

export class ReportBlock extends MarkdownRenderChild {
  constructor(el: HTMLElement, private vault: Vault, private source: string, private snapshot: Snapshot, private subscribe: Subscribe) {
    super(el);
  }

  onload() {
    const root = createRoot(this.containerEl);
    this.register(() => root.unmount());
    root.render(<Embedded vault={this.vault} source={this.source} snapshot={this.snapshot} subscribe={this.subscribe} />);
  }
}

function Embedded({ vault, source, snapshot, subscribe }: { vault: Vault; source: string; snapshot: Snapshot; subscribe: Subscribe }) {
  const { accountingSettings: settings } = React.useSyncExternalStore(subscribe, snapshot);
  const block = parseBlock(source);
  const result = useLedgerFile(vault, block?.path ?? "");
  if (!block) return <p>{t("report.invalidBlock")}</p>;
  if (!result?.ledger) return <p>{result?.error}</p>;
  const { ledger } = result;
  const { report, path, month } = block;
  const { start, end } = monthRange(month);
  const currency = ledger.options.operating_currency || settings.defaultCurrency;
  const decimals = settings.decimalPlaces;
  const household = isHousehold(ledger);
  const titles: Record<string, string> = { dashboard: "home.dashboard", "income-statement": "home.statement", "balance-sheet": "home.assets" };
  return <div className="accounting-main accounting-embed" lang={getLanguage()}>
    <strong>{t(household && titles[report] ? titles[report] : reports.get(report)!)} · {month}</strong>
    <small>{path}</small>
    {!!ledger.errors.length && <p>{t("report.partial")}</p>}
    {report === "income-statement" && <IncomeStatementView household={household} report={generateIncomeStatement(ledger, start, end, currency)} decimals={decimals} />}
    {report === "balance-sheet" && <BalanceSheetView report={generateBalanceSheet(ledger, end, currency)} decimals={decimals} />}
    {report === "trial-balance" && <TrialBalanceView report={generateTrialBalance(ledger, end, currency)} decimals={decimals} />}
    {report === "dashboard" && <DashboardView ledger={ledger} dateFrom={start} dateTo={end} currency={currency} decimals={decimals} dateFormat={settings.dateFormat} />}
  </div>;
}
