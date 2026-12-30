import type { TFile, Vault } from "obsidian";
import { readLedger, writeLedger } from "./core/document";
import { t, tFormat } from "./i18n";
import type { StoreState } from "./store";
import type { LedgerData } from "./types";
import { notifyError } from "./ui/notice";

export type LedgerDocument = ReturnType<typeof readLedger>;

// Local edits retain the original transaction objects for untouched entries.
// Match in file order, since the UI list may be sorted and contain synthetic pads.
function readLocalSave(text: string, previous: LedgerData, next: LedgerData) {
  const doc = readLedger(text);
  const written = next.directives.filter(d => d.type === "transaction");
  const parsed = doc.ledger.directives.filter(d => d.type === "transaction");
  if (written.length !== parsed.length) return doc;
  const original = new Set(previous.transactions);
  written.forEach(({ data }, i) => {
    // The parser shares this object between directives and transactions.
    if (original.has(data)) parsed[i].data.id = data.id;
  });
  return doc;
}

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

  private prepare(doc: LedgerDocument, next: LedgerData, decimals: number) {
    const path = this.file.path;
    const changed = () => this.closed || this.file.path !== path || this.state.doc !== doc;
    if (changed() || this.pending !== undefined) throw new Error(t("file.changed"));
    const text = writeLedger(doc, next, decimals);
    const saved = readLocalSave(text, doc.ledger, next);
    return {
      lock: () => { this.pending = text; },
      release: () => { delete this.pending; },
      write: () => this.vault.process(this.file, current => {
        if (changed() || current !== doc.text) throw new Error(t("file.changed"));
        return text;
      }),
      commit: () => {
        if (this.state.doc === doc) {
          this.readRequest++;
          this.publish({ ...this.state, doc: saved });
        }
      },
      rollback: async () => {
        try {
          await this.vault.process(this.file, current => {
            if (current !== text) throw new Error(t("file.changed"));
            return doc.text;
          });
          this.readRequest++;
        } catch {
          throw new Error(tFormat("split.rollback", path));
        }
      },
    };
  }

  async save(doc: LedgerDocument, next: LedgerData, decimals: number,
    paired?: { session: LedgerSession; doc: LedgerDocument; next: LedgerData }) {
    try {
      if (paired?.session === this) throw new Error(t("split.target"));
      // Validate and lock both versions before touching either file. Vault.process
      // is atomic for a single file, so compensate only if our first write is still intact.
      const primary = this.prepare(doc, next, decimals);
      const other = paired?.session.prepare(paired.doc, paired.next, decimals);
      primary.lock();
      other?.lock();
      try {
        await other?.write();
        try { await primary.write(); }
        catch (error) {
          await other?.rollback();
          throw error;
        }
        other?.commit();
        primary.commit();
      } finally {
        other?.release();
        primary.release();
      }
      return true;
    } catch (error) { notifyError(error); return false; }
  }
}
