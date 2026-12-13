import { useEffect, useState } from "preact/hooks";
import type { Vault, TAbstractFile } from "obsidian";
import { readLedger } from "../core/document";
import { tFormat } from "../i18n";
import type { LedgerData } from "../types";

interface Result {
  path: string;
  ledger?: LedgerData;
  error?: string;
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
