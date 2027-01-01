/**
 * LedgerPanel - Sidebar component for transaction entry and account management.
 */

import * as React from "preact/compat";
import type { AiProvider, DecisionModel } from "../ai/providers";
import { decisionClient } from "../ai/decisions";
import { DecisionSuggestion } from "./DecisionSuggestion";
import { DeleteTransaction } from "./DeleteTransaction";
import type { BankRule } from "../core/suggestions";
import { canSaveOccurrence, formPostings, householdKind, monthlyDrafts, occurrenceKey, possibleDuplicate, remainingAmount, scheduleKey, withSchedule } from "../core/workflows";
import { advanceOpeningDates, openingReview } from "../core/opening-dates";
import { OpeningDatePanel } from "./OpeningDates";
import { AiEntry } from "./AiEntry";
import { App, Notice } from "obsidian";
import { getLanguage, t, tFormat, tAccount } from "../i18n";
import { useDisplayDate, useStore } from "../store";
import {
  Transaction,
  Posting,
  Account,
  AccountType,
  ACCOUNT_TYPES,
  LedgerData,
  LedgerError,
  TaxCategory,
  BalanceDirective,
  JournalTemplate,
  TemplatePosting,
  TAX_CATEGORIES,
} from "../types";
import { duplicateReceiptMessage, receiptDuplicate, savePickedReceipt, type Attachment } from "../receipts";
import { AttachmentField } from "./AttachmentField";
import { Icon } from "./Icon";
import { localDate, formatNum, formatReceiptTotal, currencyLabel } from "../format";
import {
  addTransaction,
  updateTransaction,
  addAccount,
  addBalanceDirective,
  autoBalance,
  isBalanced,
  activeOn,
  isHousehold,
  updateBalanceDirective,
} from "../core/ledger";
import { exportFreeeCSV } from "../core/csv";

import { getLedgerYear, getFiscalYearFileName, getFiscalYearRange, carryForward } from "../core/fiscal";
import { CsvImportDialog } from "./CsvImportDialog";
import { getDefaultTemplates, householdTemplates, buildPostings, parseArgs } from "../core/templates";
import { AutocompleteInput } from "./AutocompleteInput";
import { MarkerField } from "./MarkerField";
import { foodLabel, foodLabels, isFood, postingTag, receiptTags, withPostingTag } from "../core/posting-tags";
import { RenameDialog } from "./RenameDialog";
import { collectPayees, collectNarrations } from "../core/completion";
import { isValidAccountName, RenameTarget } from "../core/rename";
import { getTxnMeta, mergeTransactionMetadata, parseTagsAndLinks } from "../core/metadata";
import { amountFields, decimalAmount } from "../core/amount";
import { notifyError } from "./notice";
import { formatLedgerErrorMessage } from "../core/diagnostics";
import { matchesReceiptTotal, type Draft, type DraftField } from "../ai/journal";
import type { JpTaxInstaller } from "../jp-tax";
import { JpTaxPanel } from "./SettingsPanel";
import { ReceiptPreview, receiptEvents } from "./ReceiptPreview";
import { taxSuggestion, taxSubjects, ruleEntry, percentToBasisPoints, type RuleEntry } from "../core/rule-entry";
import {
  activeYenAccounts, allocateExpense, canEditSplit, contribution, draw, householdCategory, householdEntry,
  householdPath, mirrorId, readSplit, sameYearHousehold, splitId, type SplitDraft,
} from "../core/shared-expense";
import { SplitForm } from "./SplitForm";
import { useLedgerFile } from "./useLedgerFile";

interface PluginAPI {
  app: App;
  bankRules: BankRule[];
  lastModel?: string;
  moveAttachments: boolean;
  saveReceipt(txn: Omit<Transaction, "id">, file: File): Promise<{ path: string }>;
  aiProviders?: AiProvider[];
  decisionModels: DecisionModel[];
  storage: {
    get(key: string): Promise<unknown>;
    set(key: string, value: unknown): Promise<void>;
  };
  exportCsv(name: string, content: string): Promise<void>;
  openLedger: () => void;
  openGuide: () => void;
  jpTax: JpTaxInstaller;
  checkTax: (entry?: RuleEntry) => void;
  checkRules: (entry: RuleEntry) => void;
  createYear(year: number, ledger: LedgerData): Promise<void>;
}

type PanelView = "main" | "addTransaction" | "addAccount" | "addBalance" | "templates" | "editTemplate";

export function LedgerPanel({ api }: { api: PluginAPI }) {
  const displayDate = useDisplayDate();
  const store = useStore();
  const [view, setView] = React.useState<PanelView>("main");
  const { settings, ledger, setState, saveLedger, fileName } = store;
  const decisions = React.useMemo(() => decisionClient(api.decisionModels, settings.decision), [api.decisionModels, settings.decision]);
  const household = isHousehold(ledger);
  const templateKey = household ? "householdTemplates" : "journalTemplates";
  const [simple, setSimple] = React.useState<ReturnType<typeof householdKind>>(null);
  const [split, setSplit] = React.useState<SplitDraft>();
  const target = useLedgerFile(store.vault, split?.household ?? "");

  // Transaction form state
  const [txnDate, setTxnDate] = React.useState(localDate());
  const [txnPayee, setTxnPayee] = React.useState("");
  const [txnNarration, setTxnNarration] = React.useState("");
  const [txnFlag, setTxnFlag] = React.useState<"*" | "!">("*");
  const [txnMarkers, setTxnMarkers] = React.useState("");
  const [txnNote, setTxnNote] = React.useState("");
  // Existing attachments are paths. A local file is only copied on Save.
  const [attachment, setAttachment] = React.useState<Attachment>("");

  const [aiDraft, setAiDraft] = React.useState<Draft>();
  const [nextReceipt, setNextReceipt] = React.useState(false);
  const [showOptions, setShowOptions] = React.useState(false);
  const [showAttachment, setShowAttachment] = React.useState(false);
  const journal = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    if (attachment) setShowAttachment(true);
  }, [attachment]);
  const dateInput = React.useRef<HTMLInputElement>(null);
  const japanese = getLanguage().startsWith("ja");
  const [saving, setSaving] = React.useState(false);
  const [monthly, setMonthly] = React.useState(false);
  const [occurrence, setOccurrence] = React.useState<string>();
  const [month, setMonth] = React.useState("");
  interface PostingEntry extends Posting { originalIndex?: number; amountInput?: string; receiptItem?: string }
  const emptyEntry = (): PostingEntry => ({ account: "", amount: null, currency: "" });
  const [debitEntries, setDebitEntries] = React.useState<PostingEntry[]>([emptyEntry()]);
  const [creditEntries, setCreditEntries] = React.useState<PostingEntry[]>([emptyEntry()]);
  const [showAllAccounts, setShowAllAccounts] = React.useState(false);
  const [showImport, setShowImport] = React.useState(false);
  const [showAccountsModal, setShowAccountsModal] = React.useState(false);
  const [showBalancesModal, setShowBalancesModal] = React.useState(false);

  // Template input state
  const [showTemplateInput, setShowTemplateInput] = React.useState(false);
  const [templateInput, setTemplateInput] = React.useState("");
  const [templateError, setTemplateError] = React.useState("");

  const [acIndex, setAcIndex] = React.useState(0);
  const templateInputRef = React.useRef<HTMLTextAreaElement>(null);
  // Template editing state
  const [editingTemplate, setEditingTemplate] = React.useState<JournalTemplate | null>(null);
  const [tplName, setTplName] = React.useState("");
  const [tplDescription, setTplDescription] = React.useState("");
  const [tplPayee, setTplPayee] = React.useState("");
  const [tplNarration, setTplNarration] = React.useState("");
  const [tplPostings, setTplPostings] = React.useState<TemplatePosting[]>([
    { account: "", multiplier: 1 },
    { account: "", multiplier: null },
  ]);

  // Rename dialog state
  const [renameTarget, setRenameTarget] = React.useState<{ target: RenameTarget; oldName: string } | null>(null);

  // Fiscal year state
  const currentFiscalYear = getLedgerYear(fileName, ledger, settings.fiscalYearStartMonth);
  const fiscalPeriod = getFiscalYearRange(currentFiscalYear, settings.fiscalYearStartMonth);
  const today = localDate();
  const defaultDate = today >= fiscalPeriod.start && today <= fiscalPeriod.end ? today : fiscalPeriod.start;

  const selectedMonth = month || defaultDate.slice(0, 7);
  const drafts = React.useMemo(() => monthlyDrafts(ledger, selectedMonth), [ledger, selectedMonth]);

  React.useEffect(() => {
    if (store.receipt && view !== "main") {
      new Notice(t("receipt.busy"));
      setState({ receipt: undefined });
    }
  }, [store.receipt]);

  // Editing transaction ID (set from MainView's edit button)
  const [editingId, setEditingId] = React.useState<string | null>(null);

  function closeEditor() {
    setEditingId(null);
    setSplit(undefined);
    setAiDraft(undefined);
    setTxnNote("");
    setAttachment("");
    setView("main");
  }

  React.useLayoutEffect(() => {
    if (view !== "addTransaction" || !journal.current) return;
    journal.current.scrollTop = 0;
    journal.current.focus({ preventScroll: true });
  }, [view, editingId]);

  // The same entry can be deleted from the journal while the drawer is closed.
  // Keep edits to other entries and drafts intact.
  const previousCount = React.useRef(ledger.transactions.length);
  React.useLayoutEffect(() => {
    if (ledger.transactions.length < previousCount.current && editingId &&
        !ledger.transactions.some(txn => txn.id === editingId)) closeEditor();
    previousCount.current = ledger.transactions.length;
  }, [ledger.transactions, editingId]);

  // When MainView sets editingTxnId, populate form and switch to edit view
  React.useEffect(() => {
    const txnId = store.copyTxnId ?? store.editingTxnId;
    if (!txnId || !ledger) return;
    const txn = ledger.transactions.find((t) => t.id === txnId);
    if (!txn || txn.generatedPad) {
      setState({ editingTxnId: null, copyTxnId: null });
      return;
    }

    setState({ editingTxnId: null, copyTxnId: null });
    if (saving) return;
    if (view === "main") loadForm(txn, !!store.copyTxnId);
    else void store.confirm(t("txn.replace")).then(ok => { if (ok) loadForm(txn, !!store.copyTxnId); });
  }, [store.editingTxnId, store.copyTxnId]);

  function loadForm(txn: Transaction, copy: boolean, date = defaultDate, key?: string) {
    if (mirrorId(txn)) return void new Notice(t("split.mirror"));
    if (splitId(txn) && !canEditSplit(txn)) return void new Notice(t("split.conflict"));
    setSimple(household ? householdKind(txn, settings.defaultCurrency) : null);
    setSplit(readSplit(txn));
    setAiDraft(undefined);
    setShowAllAccounts(false);
    setShowOptions(!!(getTxnMeta(txn.metadata, "note")
      || txn.flag === "!" || (!copy && getTxnMeta(txn.metadata, scheduleKey))));
    setShowAttachment(false);
    setEditingId(copy ? null : txn.id);
    setMonthly(!copy && !!getTxnMeta(txn.metadata, scheduleKey));
    setOccurrence(key);
    setTxnDate(copy ? date : txn.date);
    setTxnPayee(txn.payee || "");
    setTxnNarration(txn.narration);
    setTxnFlag(txn.flag);
    setTxnMarkers([...txn.tags.map(tag => "#" + tag), ...txn.links.map(link => "^" + link)].join(" "));
    setTxnNote(getTxnMeta(txn.metadata, "note"));
    setAttachment(copy ? "" : getTxnMeta(txn.metadata, "document"));

    const debits: PostingEntry[] = [];
    const credits: PostingEntry[] = [];
    for (const { entry, credit } of formPostings(txn, copy)) {
      (credit ? credits : debits).push(entry);
    }
    setDebitEntries(debits.length > 0 ? debits : [emptyEntry()]);
    setCreditEntries(credits.length > 0 ? credits : [emptyEntry()]);
    setView("addTransaction");
  }

  // Account form state
  const [accName, setAccName] = React.useState("");
  const [accType, setAccType] = React.useState<AccountType>("Expenses");
  const [accDate, setAccDate] = React.useState(fiscalPeriod.start);

  // Balance assertion form state
  const [balanceDate, setBalanceDate] = React.useState(localDate());
  const [balanceAccount, setBalanceAccount] = React.useState("");
  const [balanceAmount, setBalanceAmount] = React.useState("");
  const [balanceCurrency, setBalanceCurrency] = React.useState(settings.defaultCurrency);
  const [editingBalance, setEditingBalance] = React.useState<BalanceDirective | null>(null);

  const openGeneralLedger = React.useCallback((accountName: string) => {
    const fy = getFiscalYearRange(currentFiscalYear, settings.fiscalYearStartMonth);
    setState({ activeReport: "general_ledger", filterAccount: accountName, filterDateFrom: fy.start, filterDateTo: fy.end, filterQuery: "" });
  }, [api, currentFiscalYear, settings.fiscalYearStartMonth]);

  /** Check if an account is Income or Expenses (tax-relevant) */
  function isTaxRelevantAccount(accountName: string): boolean {
    if (!ledger) return false;
    const acc = ledger.accounts.find((a) => a.name === accountName);
    return acc ? acc.type === "Income" || acc.type === "Expenses" : false;
  }

  function handleEntryChange(
    side: "debit" | "credit",
    idx: number,
    field: string,
    value: string
  ) {
    const setter = side === "debit" ? setDebitEntries : setCreditEntries;
    const otherEntries = side === "debit" ? creditEntries : debitEntries;
    setter((prev) => {
      const next = [...prev];
      if (field === "amount") {
        next[idx] = { ...next[idx], amountInput: value, amount: value === "" ? null : Number(value) };
      } else if (field === "postingTag") {
        next[idx] = withPostingTag(next[idx], value);
      } else if (field === "taxCategory") {
        next[idx] = { ...next[idx], taxCategory: value ? (value as TaxCategory) : undefined };
      } else if (field === "account") {
        // Clear taxCategory when switching to a non-tax-relevant account
        const newEntry = { ...withPostingTag(next[idx], ""), account: value };
        const acc = ledger?.accounts.find((a) => a.name === value);
        if (acc && acc.type !== "Income" && acc.type !== "Expenses") {
          newEntry.taxCategory = undefined;
        }
        next[idx] = newEntry;
        // Auto-fill amount from the other side when selecting account
        if (next.length === 1 && otherEntries.length === 1 && newEntry.amount === null && otherEntries[0].amount !== null) {
          next[idx] = { ...next[idx], ...newEntry, amount: otherEntries[0].amount, amountInput: otherEntries[0].amountInput };
        }
      }
      return next;
    });
  }

  function handleAddEntry(side: "debit" | "credit") {
    const setter = side === "debit" ? setDebitEntries : setCreditEntries;
    setter((prev) => [...prev, emptyEntry()]);
  }

  function handleRemoveEntry(side: "debit" | "credit", idx: number) {
    const setter = side === "debit" ? setDebitEntries : setCreditEntries;
    setter((prev) => prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx));
  }

  function startSplit() {
    const debit = debitEntries[0], credit = creditEntries[0];
    const personal = credit.account === contribution;
    const used = new Set(ledger.transactions.map(householdPath).filter(Boolean));
    const path = used.size === 1 ? [...used][0] :
      !used.size && store.path === getFiscalYearFileName(currentFiscalYear, settings.directory)
        ? getFiscalYearFileName(currentFiscalYear, settings.directory, "household") : "";
    const total = (entry: PostingEntry) => entry.amountInput || (entry.amount === null ? "" : decimalAmount(entry).abs().toFixed());
    setSplit({
      expense: debit.account, taxCategory: debit.taxCategory, category: householdCategory(debit.account),
      total: total(debit) || total(credit), percent: "", basis: "", personal, payment: personal ? "" : credit.account,
      household: path && path !== store.path && store.vault.getFileByPath(path) ? path : "",
    });
  }

  async function handleSubmitTransaction(next: boolean) {
    if (!ledger) return;

    const original = ledger.transactions.find((t) => t.id === editingId);
    if (editingId && !original) return void new Notice(t("file.changed"));
    const entries = [
      ...debitEntries.map((entry) => ({ entry, sign: 1 })),
      ...creditEntries.map((entry) => ({ entry, sign: -1 })),
    ].filter(({ entry }) => entry.account)
      .sort((a, b) => (a.entry.originalIndex ?? Infinity) - (b.entry.originalIndex ?? Infinity));
    if (!split && entries.some(({ entry }) => entry.amountInput && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(entry.amountInput))) {
      return void new Notice(t("error.invalidAmount"));
    }
    const postings: Posting[] = split ? [] : entries.map(({ entry, sign }) => {
      const { originalIndex: _index, amountInput, exactAmount: _exact, receiptItem: _item, ...posting } = entry;
      const raw = amountInput ?? decimalAmount(entry).abs().toFixed();
      return {
        ...posting,
        ...(posting.amount === null ? { amount: null }
          : amountFields((sign < 0 ? "-" : "") + raw.replace(/^[+-]/, ""))),
        currency: posting.currency || settings.defaultCurrency,
      };
    });
    if (simple && (postings.length !== 2 || postings[0].account === postings[1].account ||
        !(Number(debitEntries[0].amount) > 0))) {
      return void new Notice(t("household.invalid"));
    }
    if (!txnDate || postings.some((p) => !ledger.accounts.some((a) => a.name === p.account && (!a.closeDate || txnDate <= a.closeDate)))) {
      return void new Notice(t("txn.invalid"));
    }

    const markers = parseTagsAndLinks(txnMarkers);
    if (!markers) return void new Notice(t("txn.invalidMarkers"));
    let txn: Omit<Transaction, "id"> = {
      date: txnDate,
      flag: txnFlag,
      payee: txnPayee || undefined,
      narration: txnNarration,
      postings,
      ...markers,
      metadata: withSchedule(original?.metadata, monthly, occurrence),
    };
    if (household && !editingId && postings.some(p => postingTag(p))) {
      txn = receiptTags(txn);
      if (!parseTagsAndLinks(txn.tags.map(tag => "#" + tag).join(" "))) return void new Notice(t("txn.invalidMarkers"));
    }

    if (split) {
      txn = allocateExpense(txn, split);
      if (household || settings.defaultCurrency !== "JPY" || !activeYenAccounts(ledger, txn)
          || txnDate < fiscalPeriod.start || txnDate > fiscalPeriod.end) throw new Error(t("split.accounts"));
      if (split.household) {
        const home = target?.ledger;
        const mirror = householdEntry(txn);
        if (!home || !sameYearHousehold(home, split.household, currentFiscalYear, settings.fiscalYearStartMonth) ||
            !activeYenAccounts(home, mirror)) throw new Error(t("split.target"));
        const existing = home.transactions.find(row => mirrorId(row) === splitId(txn));
        const similar = possibleDuplicate(home.transactions, mirror, existing?.id ?? null);
        if (similar && !await store.confirm(t("book.household") + " · " +
            tFormat("txn.duplicate", similar.date, similar.payee ?? "", similar.narration))) return;
      }
    }

    if (!isBalanced(txn)) {
      new Notice(t("error.unbalanced"));
      return;
    }

    if (!canSaveOccurrence(ledger, original, occurrence, txnDate, fiscalPeriod)) {
      return void new Notice(t("txn.monthTaken"));
    }
    const unchanged = original && attachment === getTxnMeta(original.metadata, "document");
    const sameReceipt = unchanged ? undefined : await receiptDuplicate(store.vault, ledger.transactions, attachment, editingId);
    if (sameReceipt) {
      if (!await store.confirm(duplicateReceiptMessage(sameReceipt, "save"))) return;
    } else {
      const duplicate = possibleDuplicate(ledger.transactions, txn, editingId);
      if (duplicate && !await store.confirm(tFormat("txn.duplicate", duplicate.date, duplicate.payee ?? "", duplicate.narration))) return;
    }

    let base = ledger;
    const { rows, blocked } = openingReview(ledger, fiscalPeriod, txn);
    if (rows.length) {
      if (blocked) throw new Error(t(blocked));
      const changes = rows.map(row => tAccount(row.name) + " · " + row.openDate + " → " + txnDate);
      if (!await store.confirm([t("opening.confirm"), ...changes].join("\n"))) return;
      const adjusted = advanceOpeningDates(ledger, fiscalPeriod, txn);
      if (!adjusted) throw new Error(t("file.changed"));
      base = adjusted;
    }
    const save = (path: string) => {
      txn.metadata = mergeTransactionMetadata(txn.metadata, txnNote, path);
      const updated = editingId ? updateTransaction(base, editingId, txn) : addTransaction(base, txn);
      return saveLedger(updated, split ? { before: original, after: txn } : undefined);
    };
    if (typeof attachment === "string") {
      if (!await save(attachment)) return;
    } else if ("move" in attachment) {
      const others = ledger.transactions.filter(entry => entry.id !== editingId);
      if (!await savePickedReceipt(api.app, store.path, txn.date, attachment, others, save)) return;
    } else {
      const savedPath = (await api.saveReceipt(txn, attachment)).path;
      setAttachment(savedPath);
      if (!await save(savedPath)) {
        new Notice(tFormat("receipt.retained", savedPath));
        return;
      }
    }

    setNextReceipt(!!attachment && !editingId);
    prefillForm(txnDate, "", "", [], []);
    if (next) {
      window.requestAnimationFrame(() => {
        dateInput.current?.focus();
        dateInput.current?.scrollIntoView({ block: "center" });
      });
    } else setView("main");
  }

  function submit(next: boolean) {
    if (saving) return;
    setSaving(true);
    void handleSubmitTransaction(next).catch(notifyError).finally(() => setSaving(false));
  }

  function guess(field: DraftField, unchanged: boolean) {
    return unchanged && aiDraft?.inferred?.includes(field) && <span className="accounting-inferred">{t("ai.guess")}</span>;
  }

  function renderSimple(kind: NonNullable<typeof simple>) {
    const picker = (side: "debit" | "credit", label: string, type?: AccountType) => {
      const current = (side === "debit" ? debitEntries : creditEntries)[0];
      return <label>{t("household." + label)}
        <select value={current.account} onChange={e => handleEntryChange(side, 0, "account", e.currentTarget.value)}>
          <option value="">{t("ledger.selectAccount")}</option>
          {ledger.accounts.filter(a => (type ? a.type === type : a.type === "Assets" || a.type === "Liabilities")
            && (!a.closeDate || txnDate <= a.closeDate) && (!a.currencies.length || a.currencies.includes(settings.defaultCurrency)))
            .map(a => <option key={a.name} value={a.name}>{tAccount(a.name)}</option>)}
        </select>
      </label>;
    };
    return <section className="accounting-posting-group accounting-simple">
      <div className="accounting-actions">
        {(["expense", "income", "transfer"] as const).map(value =>
          <button key={value} type="button" className="accounting-btn" aria-pressed={kind === value}
            onClick={() => {
              if (kind === value) return;
              setSimple(value);
              setDebitEntries([{ ...debitEntries[0], account: "" }]);
              setCreditEntries([{ ...creditEntries[0], account: "" }]);
            }}>{t("household." + value)}</button>)}
      </div>
      <label>{t("amount")} ({settings.defaultCurrency})
        <input type="number" min="0" step="any" value={debitEntries[0].amountInput ?? ""}
          onChange={e => {
            handleEntryChange("debit", 0, "amount", e.currentTarget.value);
            handleEntryChange("credit", 0, "amount", e.currentTarget.value);
          }} />
      </label>
      {kind === "expense" ? picker("debit", "category", "Expenses")
        : kind === "income" ? picker("credit", "category", "Income") : picker("credit", "from")}
      {kind === "expense" ? picker("credit", "from") : picker("debit", "to")}
      <button type="button" className="accounting-link" onClick={() => setSimple(null)}>{t("household.advanced")}</button>
    </section>;
  }

  /** Filter accounts by side: debit=Expenses+Assets, credit=Assets+Liabilities+Income */
  function accountsForSide(side: "debit" | "credit") {
    if (showAllAccounts) return ledger.accounts;
    const debitTypes = new Set(["Expenses", "Assets"]);
    const creditTypes = new Set(["Assets", "Liabilities", "Income", "Equity"]);
    const allowed = side === "debit" ? debitTypes : creditTypes;
    return ledger.accounts.filter((a) => allowed.has(a.type));
  }

  function showRowTag(e: PostingEntry, i: number) {
    return !!postingTag(e) || (household && isFood(e.account) &&
      (debitEntries.length > 1 || (aiDraft?.debit[i] && !!postingTag(aiDraft.debit[i]))));
  }

  function renderPostingGroup(side: "debit" | "credit", label: string, entries: PostingEntry[]) {
    const allowed = new Set(accountsForSide(side));
    const accounts = ledger.accounts.filter(a => allowed.has(a) || entries.some(e => e.account === a.name));
    return (
      <div className="accounting-posting-group">
        <h4>{label}{guess(side, entries.some((e, i) => aiDraft?.[side][i]?.account === e.account))}</h4>
        {entries.map((e, i) => (
          <div key={i} className="accounting-posting-row">
            <select
              className={aiDraft?.inferred?.includes(side) && aiDraft[side][i]?.account === e.account ? "is-inferred" : undefined}
              value={e.account}
              onChange={(ev) => handleEntryChange(side, i, "account", ev.currentTarget.value)}
            >
              <option value="">{t("account")}</option>
              {accounts.map((a) => (
                <option key={a.name} value={a.name}>{tAccount(a.name)}</option>
              ))}
            </select>
            <input
              type="number"
              step="any"
              className={aiDraft?.inferred?.includes("amount") && aiDraft[side][i]?.amount === e.amount ? "is-inferred" : undefined}
              value={e.amountInput ?? e.amount ?? ""}
              onChange={(ev) => handleEntryChange(side, i, "amount", ev.currentTarget.value)}
              placeholder={t("amount")}
            />
            {e.amount === null && <button type="button" className="accounting-btn accounting-btn-sm"
              onClick={() => {
                const value = remainingAmount(entries, side === "debit" ? creditEntries : debitEntries, i, settings.defaultCurrency);
                if (value) handleEntryChange(side, i, "amount", value);
                else new Notice(t("txn.noDifference"));
              }}>{t("txn.difference")}</button>}
            {isTaxRelevantAccount(e.account) && (
              <select
                className={aiDraft?.inferred?.includes("taxCategory") && e.taxCategory && aiDraft[side][i]?.taxCategory === e.taxCategory ? "is-inferred" : undefined}
                value={e.taxCategory || ""}
                onChange={(ev) => handleEntryChange(side, i, "taxCategory", ev.currentTarget.value)}
              >
                <option value="">{t("tax.none")}</option>
                <option value="taxable_10">{t("tax.taxable_10")}</option>
                <option value="taxable_8">{t("tax.taxable_8")}</option>
                <option value="exempt">{t("tax.exempt")}</option>
                <option value="non_taxable">{t("tax.non_taxable")}</option>
                <option value="tax_free">{t("tax.tax_free")}</option>
              </select>
            )}
            {entries.length > 1 && (
              <button
                className="accounting-btn accounting-btn-sm"
                onClick={() => handleRemoveEntry(side, i)}
              >
                ×
              </button>
            )}
            {(side === "debit" ? showRowTag(e, i) : !!postingTag(e)) && <label className="accounting-row-tag">
              {t("receipt.rowTag")}
              <select aria-label={tFormat("receipt.categoryTag", tAccount(e.account), i + 1)}
                value={postingTag(e)} onChange={ev => handleEntryChange(side, i, "postingTag", ev.currentTarget.value)}>
                <option value="">{t("tags.untagged")}</option>
                {[...new Set([...foodLabels(japanese), postingTag(e)])].filter(Boolean).map(tag =>
                  <option key={tag} value={tag}>#{tag}</option>)}
              </select>
              {aiDraft?.[side][i] && postingTag(e) && postingTag(e) === postingTag(aiDraft[side][i]) &&
                <span className="accounting-inferred">{t("ai.guess")}</span>}
            </label>}
            {e.receiptItem && <small className="accounting-receipt-item">{e.receiptItem}</small>}
          </div>
        ))}
        <button className="accounting-btn accounting-btn-sm" onClick={() => handleAddEntry(side)}>
          + {t("add")}
        </button>
      </div>
    );
  }

  async function handleSubmitAccount() {
    if (!ledger || !accName) return;

    const fullName = `${accType}:${accName}`;
    if (!accDate || !isValidAccountName(fullName)) return void new Notice(t("rename.error.invalid"));
    if (ledger.accounts.some(a => a.name === fullName)) return void new Notice(t("error.duplicateAccount"));
    const account: Account = {
      name: fullName,
      type: accType,
      openDate: accDate,
      currencies: [settings.defaultCurrency],
    };

    const newLedger = addAccount(ledger, account);
    if (!await saveLedger(newLedger)) return;
    setAccName("");
    setView("main");
  }

  async function handleSubmitBalance() {
    if (!balanceDate || !ledger || !balanceAccount || balanceAmount === "") return;
    if (!Number.isFinite(Number(balanceAmount)) || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(balanceAmount)) {
      return void new Notice(t("error.invalidAmount"));
    }
    const currency = balanceCurrency || settings.defaultCurrency;
    if (!/^[A-Z][A-Z0-9]*$/.test(currency)) return void new Notice(t("settings.invalidCurrency"));
    const account = ledger.accounts.find(a => a.name === balanceAccount);
    if (!account || !activeOn(account, balanceDate)) return void new Notice(t("txn.invalid"));
    const balanceDirective: BalanceDirective = {
      type: "balance", date: balanceDate, account: balanceAccount, ...amountFields(balanceAmount), currency,
    };
    const newLedger = editingBalance
      ? updateBalanceDirective(ledger, editingBalance, balanceDirective)
      : addBalanceDirective(ledger, balanceDirective);
    if (!newLedger) return void new Notice(t("file.changed"));
    if (!await saveLedger(newLedger)) return;
    setBalanceAmount("");
    setEditingBalance(null);
    setView("main");
  }

  function handleEditBalanceFromError(error: LedgerError) {
    if (error.directiveIndex !== undefined) startEditBalanceDirective(error.directiveIndex);
  }

  function startEditBalanceDirective(index: number) {
    if (!ledger) return;
    const dir = ledger.directives[index];
    if (dir.type !== "balance") return;
    setShowBalancesModal(false);
    setEditingBalance(dir);
    setBalanceDate(dir.date);
    setBalanceAccount(dir.account);
    setBalanceAmount(decimalAmount(dir).toFixed());
    setBalanceCurrency(dir.currency);
    setView("addBalance");
  }

  async function handleExportFreeeCSV() {
    if (!ledger) return;
    setExporting(true);
    try {
      const { start, end } = getFiscalYearRange(currentFiscalYear, settings.fiscalYearStartMonth);
      const txns = ledger.transactions.filter((txn) => txn.date >= start && txn.date <= end);
      if (txns.length === 0) {
        new Notice(t("export.noTransactions"));
        return;
      }

      const csv = exportFreeeCSV(ledger, start, end, settings.defaultCurrency, t);
      await api.exportCsv(`freee_${currentFiscalYear}.csv`, csv);
    } catch (e) {
      new Notice(e instanceof Error ? e.message : String(e));
    } finally {
      setExporting(false);
    }
  }

  const [exporting, setExporting] = React.useState(false);

  async function handleCarryForward() {
    if (!ledger) return;
    const nextYear = currentFiscalYear + 1;
    let newLedger: LedgerData;
    try {
      newLedger = carryForward(ledger, nextYear, settings.fiscalYearStartMonth, settings.defaultCurrency);
    } catch (error) {
      const detail = ledger.errors[0] ? formatLedgerErrorMessage(ledger.errors[0]) : String(error);
      return void new Notice(tFormat("fiscal.cannotClose", detail));
    }
    if (!await store.confirm(tFormat("fiscal.carryForwardConfirm", nextYear))) return;
    await api.createYear(nextYear, newLedger);
  }

  // --- Template management ---
  function startEditTemplate(tmpl: JournalTemplate | null) {
    if (tmpl) {
      setEditingTemplate(tmpl);
      setTplName(tmpl.name);
      setTplDescription(tmpl.description);
      setTplPayee(tmpl.payee || "");
      setTplNarration(tmpl.narration);
      setTplPostings([...tmpl.postings]);
    } else {
      setEditingTemplate(null);
      setTplName("");
      setTplDescription("");
      setTplPayee("");
      setTplNarration("");
      setTplPostings([
        { account: "", multiplier: 1 },
        { account: "", multiplier: null },
      ]);
    }
    setView("editTemplate");
  }

  async function handleSaveTemplate() {
    if (!tplName || !tplNarration) return;

    // Validate name uniqueness (exclude self when editing)
    const duplicate = store.templates.find(
      (t) => t.name === tplName && t.id !== (editingTemplate?.id ?? ""),
    );
    if (duplicate) {
      new Notice(t("template.error.duplicateName"));
      return;
    }

    // Validate postings: filter empties, then enforce rules
    const validPostings = tplPostings.filter((p) => p.account);
    if (validPostings.length < 2) {
      new Notice(t("template.error.minPostings"));
      return;
    }
    const autoCount = validPostings.filter((p) => p.multiplier === null).length;
    if (autoCount > 1) {
      new Notice(t("template.error.multiAuto"));
      return;
    }

    const templates = [...store.templates];
    const newTmpl: JournalTemplate = {
      id: editingTemplate?.id || `tpl_${Date.now().toString(36)}`,
      name: tplName,
      description: tplDescription || tplNarration,
      payee: tplPayee || undefined,
      narration: tplNarration,
      postings: validPostings,
    };

    if (editingTemplate) {
      const idx = templates.findIndex((t) => t.id === editingTemplate.id);
      if (idx >= 0) templates[idx] = newTmpl;
    } else {
      templates.push(newTmpl);
    }

    await api.storage.set(templateKey, templates);

    setView("templates");
  }

  async function handleDeleteTemplate(id: string) {
    const templates = store.templates.filter((t) => t.id !== id);
    await api.storage.set(templateKey, templates);
  }

  async function handleResetTemplates() {
    if (!await store.confirm(t("template.resetConfirm"))) return;
    const templates = household ? householdTemplates() : getDefaultTemplates();
    await api.storage.set(templateKey, templates);

  }

  function handleTplPostingChange(idx: number, field: string, value: string) {
    setTplPostings((prev) => {
      const next = [...prev];
      if (field === "account") {
        next[idx] = { ...next[idx], account: value };
      } else if (field === "multiplier") {
        next[idx] = { ...next[idx], multiplier: value === "" ? null : Number(value) };
      } else if (field === "taxCategory") {
        next[idx] = { ...next[idx], taxCategory: value ? (value as TaxCategory) : undefined };
      }
      return next;
    });
  }

  // --- Template input with / autocomplete ---
  const acItems = React.useMemo(() => {
    if (!templateInput.startsWith("/")) return [];
    const query = templateInput.slice(1).split(/\s/)[0].toLowerCase();
    return store.templates.filter(
      (tmpl) =>
        tmpl.name.toLowerCase().includes(query) ||
        tmpl.description.toLowerCase().includes(query),
    );
  }, [templateInput, store.templates]);

  const showAc = templateInput.startsWith("/") && !templateInput.includes(" ") && acItems.length > 0;

  function handleTemplateInputChange(value: string) {
    setTemplateInput(value);
    setAcIndex(0);
    setTemplateError("");
  }

  function handleAcSelect(tmpl: JournalTemplate) {
    setTemplateInput(`/${tmpl.name} `);
    setAcIndex(0);
    templateInputRef.current?.focus();
  }

  function handleTemplateKeyDown(e: KeyboardEvent) {
    if (showAc) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setAcIndex((i) => (i + 1) % acItems.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setAcIndex((i) => (i - 1 + acItems.length) % acItems.length);
      } else if (e.key === "Tab" || e.key === "Enter") {
        e.preventDefault();
        handleAcSelect(acItems[acIndex]);
      } else if (e.key === "Escape") {
        e.preventDefault();
        setTemplateInput("");
      }
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleTemplateSubmit();
    }
  }

  /** Pre-fill the transaction form and switch to edit view. */
  function prefillForm(
    date: string,
    payee: string,
    narration: string,
    debits: PostingEntry[],
    credits: PostingEntry[],
  ) {
    setSplit(undefined);
    setSimple(household && !debits.length && !credits.length ? "expense" : null);
    setAiDraft(undefined);
    setShowOptions(false);
    setShowAttachment(false);
    setShowAllAccounts(false);
    setTxnDate(date);
    setTxnPayee(payee);
    setTxnNarration(narration);
    setTxnMarkers("");
    setMonthly(false);
    setOccurrence(undefined);
    setTxnNote("");
    setAttachment("");
    setTxnFlag("*");
    setDebitEntries(debits.length > 0 ? debits : [emptyEntry()]);
    setCreditEntries(credits.length > 0 ? credits : [emptyEntry()]);
    setEditingId(null);
    setShowTemplateInput(false);
    setTemplateInput("");
    setTemplateError("");

    setView("addTransaction");
  }

  function draftEntry(posting: Posting): PostingEntry {
    return { ...posting, amountInput: decimalAmount(posting).toFixed() };
  }

  function handleTemplateSubmit() {
    const input = templateInput.trim();
    if (!ledger) return;
    if (!input) return;

    // Slash command: /{name} {amount} [{narration}]
    const slashMatch = input.match(/^\/(\S+)\s*(.*)/);
    if (slashMatch) {
      const cmdName = slashMatch[1];
      const args = slashMatch[2];
      const tmpl = store.templates.find((tt) => tt.name === cmdName);
      if (!tmpl) { setTemplateError(t("template.error.deleted")); return; }
      const parsed = parseArgs(args);
      if (!parsed) { setTemplateError(`${t("template.error.usage")}\n/${tmpl.name} {${t("amount")}} [${t("txn.narration")}]`); return; }

      const postings = buildPostings(tmpl.postings, parsed.amount, settings.defaultCurrency, settings.decimalPlaces);
      const tmp = autoBalance({ id: "__tmp__", date: "", flag: "*", narration: "", postings, tags: [], links: [] });
      const debits: PostingEntry[] = [];
      const credits: PostingEntry[] = [];
      for (const p of tmp.postings) {
        if (p.amount !== null && p.amount < 0) {
          credits.push({ ...p, amount: Math.abs(p.amount) });
        } else {
          debits.push({ ...p });
        }
      }
      prefillForm(defaultDate, tmpl.payee || "", parsed.narration || tmpl.narration, debits, credits);
      return;
    }

    setTemplateError(t("template.inputHint"));
  }

  // --- Render ---

  if (view === "addTransaction") {
    const original = ledger.transactions.find(txn => txn.id === editingId);
    const receiptTotal = aiDraft?.receiptTotal;
    const decision = aiDraft?.decision;
    const income = simple === "income" || creditEntries[0].account.startsWith("Income:");
    const category = income ? creditEntries[0] : debitEntries[0];
    const categoryType = income ? "Income" : "Expenses";
    const suggest = decisions && !split && !aiDraft && !editingId && simple !== "transfer" &&
      debitEntries.length === 1 && creditEntries.length === 1 && (txnPayee.trim() || txnNarration.trim()) &&
      (!category.account || category.account.startsWith(categoryType + ":"));
    const mismatch = receiptTotal && !matchesReceiptTotal(receiptTotal, debitEntries, creditEntries);
    const subject = japanese && !household && (split ? "SharedExpense" : taxSuggestion(txnPayee + " " + txnNarration, debitEntries));
    const entry = (): RuleEntry => split ? { date: txnDate, businessShareBp: percentToBasisPoints(split.percent) }
      : ruleEntry(txnDate, debitEntries, settings.defaultCurrency);
    const canSplit = !household && settings.defaultCurrency === "JPY" &&
      ledger.accounts.some(a => a.name === draw || a.name === contribution) &&
      debitEntries.length === 1 && creditEntries.length === 1 &&
      (!debitEntries[0].account || debitEntries[0].account.startsWith("Expenses:")) &&
      (!creditEntries[0].account || /^(Assets|Liabilities):/.test(creditEntries[0].account) || creditEntries[0].account === contribution) &&
      [...debitEntries, ...creditEntries].every(p => (!p.currency || p.currency === "JPY") && !p.comment && !p.taxComment && !p.metadata);
    return (
      <div className="accounting-panel accounting-journal" ref={journal} tabIndex={-1}
        {...receiptEvents(setAttachment, notifyError, saving)}>
        <div className="accounting-panel-header">
          <h3>{editingId ? t("txn.edit") : t("txn.new")}{household && <small className="accounting-book-label">{t("book.household")}</small>}</h3>
          {original && <DeleteTransaction txn={original} editor={{ saving, setSaving }} />}
        </div>
        {aiDraft && <p className="accounting-review">{t("ai.review")}</p>}
        {decision && <div className="accounting-decision-status" role="status">
          {tFormat(decision.failed ? "decision.fallback" : "decision.result", decision.label, decision.applied, decision.total)}
          {!decision.failed && decision.applied < decision.total && " " + t("decision.kept")}
        </div>}
        <div className="accounting-review-grid">
          <ReceiptPreview app={api.app} value={attachment} />
          <div className="accounting-form">
            {receiptTotal && <div className="accounting-receipt-total" data-mismatch={!!mismatch}>
              <span>{t("receipt.readTotal")}</span>
              <strong>{formatReceiptTotal(receiptTotal)} {currencyLabel(settings.defaultCurrency)}</strong>
              {mismatch && <small role="alert">{t("receipt.totalMismatch")}</small>}
            </div>}
            <label>{t("date")}{guess("date", txnDate === aiDraft?.date)}</label>
            <input ref={dateInput} type="date" value={txnDate} onChange={(e) => setTxnDate(e.currentTarget.value)} />

            <label>{t("txn.payee")}{guess("payee", txnPayee === aiDraft?.payee)}</label>
            <AutocompleteInput
              value={txnPayee}
              onChange={setTxnPayee}
              suggestions={ledger ? collectPayees(ledger).map((c) => c.label) : []}
              placeholder={t("txn.payee")}
            />

            <label>{t("txn.narration")}{guess("narration", txnNarration === aiDraft?.narration)}</label>
            <AutocompleteInput
              value={txnNarration}
              onChange={setTxnNarration}
              suggestions={ledger ? collectNarrations(ledger, txnPayee || undefined).map((c) => c.label) : []}
              placeholder={t("txn.narration")}
            />

            {suggest && decisions && <DecisionSuggestion client={decisions}
              line={{ date: txnDate, payee: txnPayee, description: txnNarration, kind: categoryType }}
              allowTag={!parseTagsAndLinks(txnMarkers)?.tags.some(tag => foodLabel(tag, japanese))}
              apply={({ account, tag }) => {
                handleEntryChange(income ? "credit" : "debit", 0, "account", account);
                if (tag) setTxnMarkers(("#" + tag + " " + txnMarkers).trim());
              }} />}
            {split ? <SplitForm draft={split} change={setSplit} date={txnDate} home={target?.ledger}
              original={original} cancel={splitId(original) ? undefined : () => setSplit(undefined)} />
              : simple ? renderSimple(simple) : <>
                {canSplit && <button className="accounting-btn accounting-btn-sm" type="button" onClick={startSplit}>
                  {t("split.title")}
                </button>}
                {renderPostingGroup("debit", t("table.debit"), debitEntries)}
                {renderPostingGroup("credit", t("table.credit"), creditEntries)}
              </>}

            <MarkerField value={txnMarkers} onChange={setTxnMarkers}
              scoped={debitEntries.some(showRowTag)} food={debitEntries.some(p => isFood(p.account))} />
            <details className="accounting-option" open={showAttachment}
              onToggle={e => setShowAttachment(e.currentTarget.open)}>
              <summary>{t("txn.document")}{!attachment && <small>{t("receipt.drop")}</small>}</summary>
              <AttachmentField app={api.app} moveDefault={api.moveAttachments}
                rememberMove={move => { void api.storage.set("moveAttachments", move).catch(notifyError); }}
                value={attachment} onChange={setAttachment} disabled={saving} />
            </details>
            <details className="accounting-option" open={showOptions} onToggle={e => setShowOptions(e.currentTarget.open)}>
              <summary>{t("txn.more")}</summary>
              <div className="accounting-form">
                <label>{t("txn.note")}</label>
                <input
                  type="text"
                  value={txnNote}
                  onChange={(e) => setTxnNote(e.currentTarget.value)}
                  placeholder={t("txn.note")}
                />

                {!occurrence && !getTxnMeta(ledger.transactions.find(txn => txn.id === editingId)?.metadata, occurrenceKey) && <label>
                  <input type="checkbox" checked={monthly} onChange={e => setMonthly(e.currentTarget.checked)} />
                  {" "}{t("txn.monthly")}
                </label>}

                <label>
                  <input
                    type="checkbox"
                    checked={txnFlag === "!"}
                    onChange={(e) => setTxnFlag(e.currentTarget.checked ? "!" : "*")}
                  />
                  {" "}{t("txn.flag.incomplete")}
                </label>

                <label>
                  <input
                    type="checkbox"
                    checked={showAllAccounts}
                    onChange={(e) => setShowAllAccounts(e.currentTarget.checked)}
                  />
                  {" "}{t("txn.showAllAccounts")}
                </label>
              </div>
            </details>
          </div>
        </div>

        <div className="accounting-actions accounting-rule-links">
          {subject && <button type="button" className="accounting-btn accounting-btn-sm" disabled={saving}
            onClick={() => api.checkTax({ ...entry(), subject })}>{taxSubjects[subject]}を確認</button>}
          <button type="button" className="accounting-link" disabled={saving}
            onClick={() => api.checkRules(entry())}>{t("txn.checkRules")}</button>
        </div>

        <div className="accounting-form-actions">
          <button className="accounting-btn accounting-btn-primary" disabled={saving} onClick={() => submit(false)}>
            {split?.household ? t("split.save") : t("save")}
          </button>
          {!editingId && <button className="accounting-btn" disabled={saving} onClick={() => submit(true)}>
            {split?.household ? t("split.next") : t("txn.next")}
          </button>}
          <button className="accounting-btn" disabled={saving} onClick={closeEditor}>
            {t("cancel")}
          </button>
        </div>
      </div>
    );
  }

  if (view === "addAccount") {
    return (
      <div className="accounting-panel">
        <h3>{t("accounts.open")}</h3>
        <div className="accounting-form">
          <label>{t("accounts.type")}</label>
          <select value={accType} onChange={(e) => setAccType(e.currentTarget.value as AccountType)}>
            {ACCOUNT_TYPES.map((at) => (
              <option key={at} value={at}>{t(`account.${at.toLowerCase()}`)}</option>
            ))}
          </select>

          <label>{t("accounts.name")}</label>
          <input
            type="text"
            value={accName}
            onChange={(e) => setAccName(e.currentTarget.value)}
            placeholder={t("accounts.nameExample")}
          />

          <label>{t("date")}</label>
          <input type="date" value={accDate} onChange={(e) => setAccDate(e.currentTarget.value)} />
        </div>

        <div className="accounting-form-actions">
          <button className="accounting-btn accounting-btn-primary" onClick={() => void handleSubmitAccount().catch(notifyError)}>
            {t("save")}
          </button>
          <button className="accounting-btn" onClick={() => setView("main")}>
            {t("cancel")}
          </button>
        </div>
      </div>
    );
  }

  if (view === "addBalance") {
    return (
      <div className="accounting-panel">
        <h3>{editingBalance === null ? t("balance.new") : t("balance.edit")}</h3>
        <div className="accounting-form">
          <label>{t("date")}</label>
          <input type="date" value={balanceDate} onChange={(e) => setBalanceDate(e.currentTarget.value)} />

          <label>{t("account")}</label>
          <select value={balanceAccount} onChange={(e) => setBalanceAccount(e.currentTarget.value)}>
            <option value="">{t("account")}</option>
            {ledger.accounts.map((a) => (
              <option key={a.name} value={a.name}>{tAccount(a.name)}</option>
            ))}
          </select>

          <label>{t("amount")}</label>
          <input
            type="number"
            value={balanceAmount}
            onChange={(e) => setBalanceAmount(e.currentTarget.value)}
            placeholder={t("amount")}
            step="any"
          />

          <label>{t("currency")}</label>
          <input
            type="text"
            value={balanceCurrency}
            onChange={(e) => setBalanceCurrency(e.currentTarget.value.toUpperCase())}
            placeholder={settings.defaultCurrency}
          />
        </div>

        <div className="accounting-form-actions">
          <button className="accounting-btn accounting-btn-primary" onClick={() => void handleSubmitBalance().catch(notifyError)}>
            {t("save")}
          </button>
          <button className="accounting-btn" onClick={() => { setEditingBalance(null); setView("main"); }}>
            {t("cancel")}
          </button>
        </div>
      </div>
    );
  }

  if (view === "templates") {
    return (
      <div className="accounting-panel">
        <h3>{t("template.title")}</h3>
        <div className="accounting-actions">
          <button className="accounting-btn accounting-btn-primary" onClick={() => startEditTemplate(null)}>
            + {t("template.new")}
          </button>
          <button className="accounting-btn accounting-btn-sm" onClick={() => void handleResetTemplates().catch(notifyError)}>
            {t("template.resetDefaults")}
          </button>
        </div>

        <div className="accounting-account-list">
          {store.templates.map((tmpl) => (
            <div key={tmpl.id} className="accounting-account-item" style={{ flexDirection: "column", alignItems: "flex-start", gap: 4 }}>
              <div style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontWeight: 600 }}>/{tmpl.name}</span>
                <div style={{ display: "flex", gap: 4 }}>
                  <button className="accounting-btn accounting-btn-sm" onClick={() => startEditTemplate(tmpl)}>
                    {t("edit")}
                  </button>
                  <button className="accounting-btn accounting-btn-sm" onClick={() => void handleDeleteTemplate(tmpl.id).catch(notifyError)}>
                    {t("delete")}
                  </button>
                </div>
              </div>
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{tmpl.description}</span>
              <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                {tmpl.postings.map((p) => tAccount(p.account)).join(" / ")}
              </span>
            </div>
          ))}
        </div>

        <div className="accounting-form-actions">
          <button className="accounting-btn" onClick={() => setView("main")}>
            {t("close")}
          </button>
        </div>
      </div>
    );
  }

  if (view === "editTemplate") {
    const accounts = ledger?.accounts || [];
    return (
      <div className="accounting-panel">
        <h3>{editingTemplate ? t("template.edit") : t("template.new")}</h3>
        <div className="accounting-form">
          <label>{t("template.name")}</label>
          <input
            type="text"
            value={tplName}
            onChange={(e) => setTplName(e.currentTarget.value)}
            placeholder="売上入金"
          />

          <label>{t("template.description")}</label>
          <input
            type="text"
            value={tplDescription}
            onChange={(e) => setTplDescription(e.currentTarget.value)}
            placeholder={t("template.description")}
          />

          <label>{t("template.payee")}</label>
          <input
            type="text"
            value={tplPayee}
            onChange={(e) => setTplPayee(e.currentTarget.value)}
            placeholder={t("template.payee")}
          />

          <label>{t("template.narration")}</label>
          <input
            type="text"
            value={tplNarration}
            onChange={(e) => setTplNarration(e.currentTarget.value)}
            placeholder={t("template.narration")}
          />

          <h4>{t("template.postings")}</h4>
          {tplPostings.map((p, i) => (
            <div key={i} className="accounting-posting-row">
              <select
                value={p.account}
                onChange={(e) => handleTplPostingChange(i, "account", e.currentTarget.value)}
              >
                <option value="">{t("account")}</option>
                {accounts.map((a) => (
                  <option key={a.name} value={a.name}>{tAccount(a.name)}</option>
                ))}
              </select>
              <input
                type="number"
                value={p.multiplier === null ? "" : p.multiplier}
                onChange={(e) => handleTplPostingChange(i, "multiplier", e.currentTarget.value)}
                placeholder={t("template.auto")}
                title={t("template.multiplier")}
                step="any"
              />
              <select
                value={p.taxCategory || ""}
                onChange={(e) => handleTplPostingChange(i, "taxCategory", e.currentTarget.value)}
              >
                <option value="">{t("tax.none")}</option>
                {TAX_CATEGORIES.map((tc) => (
                  <option key={tc} value={tc}>{t(`tax.${tc}`)}</option>
                ))}
              </select>
              {tplPostings.length > 2 && (
                <button
                  className="accounting-btn accounting-btn-sm"
                  onClick={() => setTplPostings((prev) => prev.filter((_, j) => j !== i))}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <button
            className="accounting-btn accounting-btn-sm"
            onClick={() => setTplPostings((prev) => [...prev, { account: "", multiplier: null }])}
          >
            + {t("template.addPosting")}
          </button>
        </div>

        <div className="accounting-form-actions">
          <button className="accounting-btn accounting-btn-primary" onClick={() => void handleSaveTemplate().catch(notifyError)}>
            {t("save")}
          </button>
          <button className="accounting-btn" onClick={() => setView("templates")}>
            {t("cancel")}
          </button>
        </div>
      </div>
    );
  }

  // Main view
  const openReport = (activeReport: "dashboard" | "journal") => {
    const annual = activeReport === "dashboard" && !household;
    setState({
      activeReport, pendingOnly: false, filterDateFrom: annual ? fiscalPeriod.start : "",
      filterDateTo: annual ? fiscalPeriod.end : "", filterQuery: "", filterAccount: "",
    });
  };

  const recentTransactions = [...ledger.transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, 5);
  const balanceDirectives = ledger.directives
    .map((dir, index) => ({ dir, index }))
    .filter((item): item is { dir: Extract<typeof item.dir, { type: "balance" }>; index: number } => item.dir.type === "balance");

  return (
    <div className="accounting-panel">
      <div className="accounting-panel-header">
        <h3><span className="accounting-brand"><Icon name="book" size={20} /></span>{t("plugin.name")}</h3>
        <div className="accounting-panel-links">
          <button className="accounting-link" onClick={() => openReport("dashboard")} aria-label={t(household ? "home.dashboard" : "report.dashboard")}>
            <Icon name="dashboard" size={15} /><span>{t(household ? "home.dashboard" : "report.dashboard")}</span>
          </button>
          <button className="accounting-link" onClick={api.openGuide} aria-label={t("guide.open")}>
            <Icon name="help" size={16} />{t("guide.button")}
          </button>
        </div>
      </div>

      <div className="accounting-year">
        <Icon name="calendar" />
        <button className="accounting-btn accounting-btn-sm" onClick={api.openLedger}>
          {tFormat("fiscal.year", currentFiscalYear)} ▾
        </button>
        {household && <span>{t("book.household")}</span>}
        {japanese && !household && <button className="accounting-link" title={taxSubjects.BlueReturn}
          onClick={() => api.checkTax({ subject: "BlueReturn", year: settings.fiscalYearStartMonth === 1 ? currentFiscalYear : undefined })}>
          青色申告特別控除
        </button>}
        <button className="accounting-link" onClick={() => void handleCarryForward().catch(notifyError)}>
          {t("fiscal.carryForward")} <Icon name="next" size={14} />
        </button>
      </div>

      <div className="accounting-entry">
        <button className="accounting-btn accounting-btn-primary" onClick={() => {
          prefillForm(defaultDate, "", "", [], []);
        }}>
          <Icon name="plus" size={18} />{t("txn.new")}
        </button>
        <button className="accounting-btn accounting-btn-template" onClick={() => {
          setTemplateInput("");
          setTemplateError("");
          setShowTemplateInput(true);
        }}>
          <Icon name="template" size={17} />{t("template.use")}
        </button>
        {!!api.aiProviders?.length && <AiEntry nextReceipt={nextReceipt} app={api.app} providers={api.aiProviders} decisions={decisions}
          context={{ household, reviewOpeningDates: true, accounts: ledger.accounts, currency: settings.defaultCurrency, defaultDate, today, ...fiscalPeriod }}
          source={store.receipt} consumeSource={() => setState({ receipt: undefined })}
          lastModel={api.lastModel} remember={model => api.storage.set("lastModel", model)}
          onDraft={(draft, file, source) => {
            prefillForm(draft.date, draft.payee, draft.narration,
              draft.debit.map((p, i) => ({ ...draftEntry(p), receiptItem: draft.items?.[i] })), draft.credit.map(draftEntry));
            setAiDraft(draft);
            setAttachment(source?.path ?? file ?? "");
          }} />}
      </div>
      {ledger.transactions.some(txn => getTxnMeta(txn.metadata, scheduleKey)) && (
        <details className="accounting-recurring">
          <summary>{tFormat("txn.drafts", drafts.length)} · {selectedMonth}</summary>
          <input type="month" aria-label={t("date")} value={selectedMonth} min={fiscalPeriod.start.slice(0, 7)}
            max={fiscalPeriod.end.slice(0, 7)} onChange={e => {
              const value = e.currentTarget.value;
              if (/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value) && value + "-01" >= fiscalPeriod.start && value + "-01" <= fiscalPeriod.end) setMonth(value);
            }} />
          {drafts.map(({ txn, key, date }) => (
            <button key={key} className="accounting-link" onClick={() => loadForm(txn, true, date, key)}>
              {displayDate(date)} · {txn.payee || txn.narration || txn.postings[0].account}
            </button>
          ))}
        </details>
      )}
      <div className="accounting-tools">
        <button title={t("accounts.open")} onClick={() => setView("addAccount")}>
          <Icon name="accounts" size={18} />{t("tools.accounts")}
        </button>
        <button
          title={t("balance.new")}
          onClick={() => {
            setEditingBalance(null);
            setBalanceDate(defaultDate);
            setBalanceAccount("");
            setBalanceAmount("");
            setBalanceCurrency(settings.defaultCurrency);
            setView("addBalance");
          }}
        >
          <Icon name="check" size={18} />{t("tools.balance")}
        </button>
        <button title={t("template.title")} onClick={() => setView("templates")}>
          <Icon name="edit" size={18} />{t("tools.templates")}
        </button>
      </div>

      {showTemplateInput && (
        <div className="accounting-dialog-overlay" onClick={() => setShowTemplateInput(false)}>
          <div className="accounting-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="accounting-dialog-header">
              <h3>{t("template.use")}</h3>
              <button className="accounting-icon-btn" aria-label={t("close")} onClick={() => setShowTemplateInput(false)}>×</button>
            </div>
            <div className="accounting-dialog-body">
              <p style={{ fontSize: 12, color: "var(--text-muted)", margin: "0 0 8px" }}>{t("template.inputHint")}</p>
              <div style={{ position: "relative" }}>
                <textarea
                  ref={templateInputRef}
                  value={templateInput}
                  onChange={(e) => handleTemplateInputChange(e.currentTarget.value)}
                  onKeyDown={handleTemplateKeyDown}
                  placeholder="/…"
                  autoFocus
                  rows={3}
                />
                {showAc && (
                  <div className="accounting-autocomplete">
                    {acItems.map((tmpl, i) => (
                      <div
                        key={tmpl.id}
                        className={`accounting-autocomplete-item${i === acIndex ? " accounting-autocomplete-active" : ""}`}
                        onMouseDown={(e) => { e.preventDefault(); handleAcSelect(tmpl); }}
                        onMouseEnter={() => setAcIndex(i)}
                      >
                        <span className="accounting-autocomplete-name">/{tmpl.name}</span>
                        <span className="accounting-autocomplete-desc">{tmpl.description}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {templateError && (
                <pre className="accounting-template-error">{templateError}</pre>
              )}
            </div>
            <div className="accounting-dialog-footer">
              <button className="accounting-btn" onClick={() => setShowTemplateInput(false)}>{t("cancel")}</button>
              <button className="accounting-btn accounting-btn-primary" onClick={handleTemplateSubmit} disabled={(!templateInput.trim())}>
                {t("template.use")}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="accounting-stats">
        <button
          type="button"
          className="accounting-stat"
          onClick={() => setShowAccountsModal(true)}
        >
          <span className="accounting-stat-label">{t("accounts.list")}</span>
          <span className="accounting-stat-value">{ledger.accounts.length}<Icon name="right" size={14} /></span>
        </button>
        <button type="button" className="accounting-stat" onClick={() => openReport("journal")}>
          <span className="accounting-stat-label">{t("report.journal")}</span>
          <span className="accounting-stat-value">{ledger.transactions.length}<Icon name="right" size={14} /></span>
        </button>
        <button
          type="button"
          className="accounting-stat"
          onClick={() => setShowBalancesModal(true)}
        >
          <span className="accounting-stat-label">{t("balance.list")}</span>
          <span className="accounting-stat-value">{balanceDirectives.length}<Icon name="right" size={14} /></span>
        </button>
      </div>

      {ledger.errors.length > 0 && (
        <div className="accounting-errors">
          {ledger.errors.some(e => e.messageKey === "error.beforeOpen") &&
            <OpeningDatePanel ledger={ledger} period={fiscalPeriod} edit={txn => loadForm(txn, false)}
              save={saveLedger} providers={api.aiProviders} lastModel={api.lastModel} />}
          {ledger.errors.filter(e => e.messageKey !== "error.beforeOpen").slice(0, 5).map((e, i) => (
            <div key={i} className={`accounting-error accounting-error-${e.severity}`}>
              <span>{formatLedgerErrorMessage(e)}</span>
              {e.messageKey === "error.balanceAssertion" && (
                <button
                  type="button"
                  className="accounting-error-action"
                  onClick={() => handleEditBalanceFromError(e)}
                >
                  {t("edit")}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <h4>{t("txn.recent")}</h4>
      <div className="accounting-recent-txn-list">
        {recentTransactions.length === 0 ? (
          <div className="accounting-empty-state">{t("txn.empty")}</div>
        ) : recentTransactions.map((txn) => {
          const amountPosting = txn.postings.find((p) => p.amount !== null && p.amount > 0)
            || txn.postings.find((p) => p.amount !== null);
          const amount = amountPosting?.amount ?? null;
          const kind = txn.postings.some(p => p.account.startsWith("Income:")) ? "income"
            : txn.postings.some(p => p.account.startsWith("Expenses:")) ? "expenses" : "transfer";
          const accountSummary = txn.postings
            .slice(0, 2)
            .map((p) => tAccount(p.account))
            .join(" / ");
          return (
            <div key={txn.id} className="accounting-recent-row">
            <button
              type="button"
              className="accounting-recent-txn-item"
              title={mirrorId(txn) ? t("split.mirror") : [txn.payee, txn.narration, accountSummary].filter(Boolean).join(" · ")}
              disabled={txn.generatedPad || !!mirrorId(txn)} onClick={() => setState({ editingTxnId: txn.id })}
            >
              <span className={`accounting-symbol accounting-tone-${kind}`}><Icon name={kind} size={17} /></span>
              <span className="accounting-recent-main">
                <strong>{txn.payee || txn.narration || accountSummary}</strong>
                <span>{[!!(splitId(txn) || mirrorId(txn)) && t("split.title"), txn.payee && txn.narration, accountSummary].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="accounting-recent-end">
                {amount !== null && amountPosting && (
                  <strong>{formatNum(Math.abs(amount), settings.decimalPlaces)} {currencyLabel(amountPosting.currency)}</strong>
                )}
                <span>{displayDate(txn.date)}</span>
              </span>
            </button>
            <button className="accounting-icon-btn" aria-label={t("txn.copy")} title={t("txn.copy")}
              disabled={txn.generatedPad || !!mirrorId(txn)} onClick={() => loadForm(txn, true)}><Icon name="copy" /></button>
            <DeleteTransaction txn={txn} />
            </div>
          );
        })}
      </div>

      {showAccountsModal && (
        <div className="accounting-dialog-overlay" onClick={() => setShowAccountsModal(false)}>
          <div className="accounting-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="accounting-dialog-header">
              <h3>{t("accounts.list")}</h3>
              <button className="accounting-icon-btn" aria-label={t("close")} onClick={() => setShowAccountsModal(false)}>×</button>
            </div>
            <div className="accounting-dialog-body">
              <div className="accounting-account-list accounting-account-list-modal">
                {ledger.accounts.map((a) => (
                  <div
                    key={a.name}
                    className="accounting-account-item"
                  >
                    <button className="accounting-account-open" onClick={() => {
                      openGeneralLedger(a.name);
                      setShowAccountsModal(false);
                    }}>
                      <span className={`accounting-account-type accounting-type-${a.type.toLowerCase()}`}>
                        {t(`account.${a.type.toLowerCase()}`)}
                      </span>
                      <span className="accounting-account-name">{tAccount(a.name)}</span>
                    </button>
                    <button
                      className="accounting-icon-btn" aria-label={t("rename")}
                      onClick={() => {
                        setShowAccountsModal(false);
                        setRenameTarget({ target: "account", oldName: a.name });
                      }}
                      title={t("rename")}
                    >
                      <Icon name="edit" size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {showBalancesModal && (
        <div className="accounting-dialog-overlay" onClick={() => setShowBalancesModal(false)}>
          <div className="accounting-dialog" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
            <div className="accounting-dialog-header">
              <h3>{t("balance.list")}</h3>
              <button className="accounting-icon-btn" aria-label={t("close")} onClick={() => setShowBalancesModal(false)}>×</button>
            </div>
            <div className="accounting-dialog-body">
              <div className="accounting-balance-list">
                {balanceDirectives.length === 0 ? (
                  <div className="accounting-empty-state">{t("balance.empty")}</div>
                ) : balanceDirectives.map(({ dir, index }) => (
                  <button
                    key={`${dir.date}:${dir.account}:${dir.currency}:${index}`}
                    type="button"
                    className="accounting-balance-item"
                    onClick={() => startEditBalanceDirective(index)}
                  >
                    <span className="accounting-balance-date">{displayDate(dir.date)}</span>
                    <span className="accounting-balance-account">{tAccount(dir.account)}</span>
                    <span className="accounting-balance-amount">
                      {formatNum(dir.amount, settings.decimalPlaces)} {dir.currency}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {renameTarget && (
        <RenameDialog
          ledger={ledger}
          target={renameTarget.target}
          oldName={renameTarget.oldName}
          onRename={saveLedger}
          onClose={() => setRenameTarget(null)}
        />
      )}

      {japanese && !household && <JpTaxPanel installer={api.jpTax} onCheck={() => api.checkTax()} />}

      <h4>{t("tools.data")}</h4>
      <div className="accounting-io">
        <button className="accounting-btn" onClick={() => setShowImport(true)}>
          <Icon name="upload" />{t("import.csv")}
        </button>
        <button className="accounting-btn" onClick={() => void handleExportFreeeCSV().catch(notifyError)} disabled={exporting}>
          <Icon name="download" />{exporting ? t("export.exporting") : t("export.freeeCSV")}
        </button>
      </div>

      {showImport && (
        <CsvImportDialog
          decisions={decisions}
          rules={api.bankRules} path={store.path} remember={rules => api.storage.set("bankRules", rules)}
          ledger={ledger}
          settings={settings}
          onImport={async (newLedger) => {
            const saved = await saveLedger(newLedger);
            if (saved) setShowImport(false);
            return saved;
          }}
          onClose={() => setShowImport(false)}
        />
      )}
    </div>
  );
}
