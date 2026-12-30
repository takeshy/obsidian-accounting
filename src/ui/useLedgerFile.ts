import { useEffect, useState } from "preact/hooks";
import type { Vault, TAbstractFile } from "obsidian";
import { readLedger } from "../core/document";
import { isHousehold } from "../core/ledger";
import { periodSource, type Period } from "../core/period-comparison";
import { useStore } from "../store";
import { t, tFormat } from "../i18n";
import type { LedgerData } from "../types";

interface Result {
  path: string;
  ledger?: LedgerData;
  error?: string;
}

/** Pick an adjacent year without switching the active ledger or its entry target. */
export function usePeriodLedger(period?: Period): Result {
  const { ledger, vault, path, settings } = useStore();
  const source = period ? periodSource(path, ledger, period, settings.fiscalYearStartMonth) : path;
  const result = useLedgerFile(vault, source === path ? "" : source);
  if (source === path) return { path, ledger };
  if (!result?.ledger) return { path: source, error: result?.error };
  if (isHousehold(ledger) !== isHousehold(result.ledger)) return { path: source, error: t("compare.bookMismatch") };
  const unit = result.ledger.options.operating_currency;
  if (unit && unit !== settings.defaultCurrency) return { path: source, error: t("report.currencyMismatch") };
  return result;
}

// Read-only reports also work for ledgers that have no open workspace leaf.
export function useLedgerFile(vault: Vault, path: string) {
  const [result, setResult] = useState<Result>();
  useEffect(() => {
    if (!path) return;
    let request = 0;
    const refresh = async () => {
      const id = ++request;
      try {
        const file = vault.getFileByPath(path);
        if (file) {
          const text = await vault.read(file);
          if (id === request) setResult({ path, ledger: readLedger(text).ledger });
          return;
        }
      } catch { /* A sync or rename may remove the file during the read. */ }
      if (id === request) setResult({ path, error: tFormat("report.missing", path) });
    };
    const changed = (file: TAbstractFile, oldPath?: string) => {
      if (file.path === path || oldPath === path) void refresh();
    };
    const refs = [vault.on("modify", changed), vault.on("create", changed), vault.on("delete", changed), vault.on("rename", changed)];
    void refresh();
    return () => { request++; refs.forEach(ref => vault.offref(ref)); };
  }, [vault, path]);
  return result?.path === path ? result : undefined;
}
