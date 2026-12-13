import type { TFile, Vault } from "obsidian";
import { readLedger, writeLedger } from "./core/document";
import { t } from "./i18n";
import type { StoreState } from "./store";
import type { LedgerData } from "./types";
import { notifyError } from "./ui/notice";

export type LedgerDocument = ReturnType<typeof readLedger>;

interface Snapshot {
  doc?: LedgerDocument;
  revision: number;
  ui: Partial<StoreState>;
}

// A report and its sidebar form must edit the same version of the file, even
// when a note replaces the report in its leaf.
export class LedgerSession {
  private state: Snapshot = { revision: 0, ui: {} };
  private listeners = new Set<() => void>();
  private pending?: string;
  private readRequest = 0;
  private closed = false;
  reports = 0;

  constructor(readonly file: TFile, readonly id: number, private vault: Vault) {}

  snapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private publish(state: Snapshot) {
    this.state = state;
    for (const update of this.listeners) update();
  }

  setUI(partial: Partial<StoreState>) {
    this.publish({ ...this.state, ui: { ...this.state.ui, ...partial } });
  }

  renamed() {
    this.publish({ ...this.state });
  }

  async refresh() {
    const request = ++this.readRequest;
    const text = await this.vault.read(this.file);
    if (this.closed || request !== this.readRequest || text === this.state.doc?.text || text === this.pending) return;
    this.publish({ doc: readLedger(text), revision: this.state.revision + 1, ui: {} });
  }

  close() {
    this.closed = true;
    this.publish({ revision: this.state.revision + 1, ui: {} });
  }

  async save(doc: LedgerDocument, next: LedgerData, decimals: number) {
    try {
      if (this.closed || this.state.doc !== doc || this.pending !== undefined) throw new Error(t("file.changed"));
      const text = writeLedger(doc, next, decimals);
      this.pending = text;
      try {
        await this.vault.process(this.file, current => {
          if (this.closed || this.state.doc !== doc || current !== doc.text) throw new Error(t("file.changed"));
          return text;
        });
        if (this.state.doc === doc) {
          this.readRequest++;
          this.publish({ ...this.state, doc: readLedger(text) });
        }
      } finally { delete this.pending; }
      return true;
    } catch (error) { notifyError(error); return false; }
  }
}
