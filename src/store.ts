import type { TFile, Vault } from "obsidian";
import * as React from "preact/compat";
import { LedgerData, ReportType, AccountingSettings, JournalTemplate } from "./types";

export interface StoreState {
  ledger: LedgerData;
  fileName: string;
  activeReport: ReportType;
  settings: AccountingSettings;
  filterDateFrom: string;
  filterDateTo: string;
  filterAccount: string;
  filterQuery: string;
  editingTxnId: string | null;
  copyTxnId?: string | null;
  receipt?: TFile;
  pendingOnly?: boolean;
  templates: JournalTemplate[];
}
export interface LedgerStore extends StoreState {
  setState: (partial: Partial<StoreState>) => void;
  openDocument(path: string): Promise<void>;
  path: string;
  vault: Vault;
  confirm(message: string): Promise<boolean>;
  saveLedger: (ledger: LedgerData) => Promise<boolean>;
}
export const LedgerContext = React.createContext<LedgerStore | null>(null);
export function useStore(): LedgerStore {
  const store = React.useContext(LedgerContext);
  if (!store) throw new Error("Missing ledger view");
  return store;
}

export function useDisplayDate(): (date: string) => string {
  const { settings } = useStore();
  return (date) => {
    if (settings.dateFormat === "yyyy-MM-dd") return date;
    const [year, month, day] = date.split("-");
    return settings.dateFormat === "dd/MM/yyyy" ? [day, month, year].join("/") : [month, day, year].join("/");
  };
}
