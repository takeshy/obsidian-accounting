import * as React from "preact/compat";
import { createRoot } from "preact/compat/client";
import { App, Modal, Platform, type TFile, arrayBufferToBase64 } from "obsidian";
import { Draft, JournalContext, requestDraft } from "../ai/journal";
import type { DecisionClient } from "../ai/decisions";
import { AiProvider, Model, Receipt, providerName, usableModel } from "../ai/providers";
import { t, tFormat } from "../i18n";
import { duplicateReceiptMessage, formats, loadReceipt, receiptDuplicate, receiptExtension } from "../receipts";
import { useStore } from "../store";
import { notifyError } from "./notice";
import { ReceiptPreview, receiptEvents } from "./ReceiptPreview";
import { Icon } from "./Icon";

interface Props {
  decisions?: DecisionClient;
  nextReceipt?: boolean;
  providers: AiProvider[];
  context: JournalContext;
  onDraft: (draft: Draft, file?: File, source?: TFile) => void;
  source?: TFile;
  consumeSource: () => void;
  lastModel?: string;
  remember: (model: string) => Promise<void>;
}

export function AiEntry(props: Props & { app: App }) {
  const { app, providers, context, onDraft, source } = props;
  const store = useStore();
  React.useEffect(() => {
    if (source) {
      props.consumeSource();
      open();
    }
  }, [source]);
  const modal = React.useRef<Modal | null>(null);
  React.useLayoutEffect(() => () => modal.current?.close(),
    [providers, context.accounts, context.currency, context.start, context.end, props.decisions]);

  function open() {
    if (modal.current) return;
    const dialog = new Modal(app);
    modal.current = dialog;
    dialog.setTitle(t("ai.title"));
    dialog.modalEl.addClass("accounting-ai-modal");
    const root = createRoot(dialog.contentEl);
    dialog.onClose = () => {
      modal.current = null;
      root.unmount();
    };
    dialog.open();
    root.render(<AiForm {...props} close={() => dialog.close()} checkDuplicate={async (attachment, signal) => {
      const duplicate = await receiptDuplicate(app.vault, store.ledger.transactions, attachment, null, signal);
      if (signal.aborted) return false;
      return !duplicate || store.confirm(duplicateReceiptMessage(duplicate, "send"));
    }} onDraft={(draft, file, original) => {
      dialog.close();
      onDraft(draft, file, original);
    }} />);
  }
  return (
    <button className="accounting-btn accounting-ai-entry" onClick={open}>
      <Icon name="sparkles" />{t(props.nextReceipt ? "ai.next" : "ai.title")}
    </button>
  );
}

async function readReceipt(file: File): Promise<Receipt> {
  const extension = receiptExtension(file);
  return {
    name: "receipt." + extension, mimeType: file.type, type: extension === "pdf" ? "pdf" : "image",
    data: arrayBufferToBase64(await file.arrayBuffer()),
  };
}

interface Choice { provider: AiProvider; model: Model; label: string }

export function useModelPicker(providers: AiProvider[], lastModel?: string, busy = false) {
  const [models, setModels] = React.useState<Choice[]>();
  const [model, setModel] = React.useState("");
  const choice = model === "" ? undefined : models?.[Number(model)];
  React.useLayoutEffect(() => {
    let mounted = true;
    void Promise.all(providers.map(provider => provider.listModels().then(
      items => items.filter(m => usableModel(provider, m, Platform.isMobile)).map(model => ({ provider, model })),
      () => [],
    ))).then(lists => {
      if (!mounted) return;
      const several = providers.length > 1;
      const available = lists.flat().map(({ provider, model }) => ({
        provider, model, label: several ? `${model.name} (${providerName(provider)})` : model.name,
      }));
      setModels(available);
      const previous = available.findIndex(m => m.provider.id + ":" + m.model.id === lastModel);
      if (previous >= 0) setModel(String(previous));
      else if (available.length === 1) setModel("0");
    });
    return () => { mounted = false; };
  }, [providers]);
  return { choice, picker: <>
      <label>{t("ai.model")}
        <select value={model} disabled={busy || !models?.length} onChange={e => setModel(e.currentTarget.value)}>
          <option value="">{models ? t("ai.select") : t("ai.loading")}</option>
          {models?.map((m, i) => <option key={`${m.provider.id}:${m.model.id}`} value={String(i)}>{m.label}</option>)}
        </select>
      </label>
      {models?.length === 0 && <div role="alert">{t("ai.noModels")}</div>}
  </> };
}

function AiForm({ app, providers, context, onDraft, close, source, lastModel, remember, checkDuplicate, decisions }: Props & {
  app: App; close: () => void; checkDuplicate: (attachment: string | File, signal: AbortSignal) => Promise<boolean>;
}) {
  const [original, setOriginal] = React.useState(source);
  const [input, setInput] = React.useState("");
  const [file, setFile] = React.useState<File>();
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const { choice, picker: modelPicker } = useModelPicker(providers, lastModel, busy);
  const [classify, setClassify] = React.useState(!!decisions);
  const description = React.useRef<HTMLTextAreaElement>(null);
  const picker = React.useRef<HTMLInputElement>(null);
  const camera = React.useRef<HTMLInputElement>(null);
  function choose(input: HTMLInputElement) {
    const selected = input.files?.[0];
    input.value = "";
    if (!selected) return;
    try {
      receiptExtension(selected);
      attach(selected);
    } catch (err) { setError(err instanceof Error ? err.message : t("ai.fileError")); }
  }
  function attach(selected: File) {
    setOriginal(undefined);
    setFile(selected);
    setError("");
  }
  const request = React.useRef<AbortController | null>(null);
  React.useLayoutEffect(() => {
    description.current?.focus();
    return () => request.current?.abort();
  }, [providers]);

  async function generate() {
    if (!choice || request.current || (!file && !original && !input.trim())) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      const attachment = original?.path ?? file;
      if (attachment && !await checkDuplicate(attachment, controller.signal)) return;
      if (controller.signal.aborted) return;
      const selected = original ? await loadReceipt(app.vault, original) : file;
      const receipt = selected && await readReceipt(selected);
      if (controller.signal.aborted) return;
      const draft = await requestDraft(choice.provider, choice.model.id, context, input, receipt, controller.signal,
        classify ? decisions : undefined);
      if (!controller.signal.aborted) {
        void remember(choice.provider.id + ":" + choice.model.id).catch(notifyError);
        onDraft(draft, file, original);
      }
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : t("ai.failed"));
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <div className="accounting-ai" {...receiptEvents(attach, err => setError(err.message), busy)}>
      {modelPicker}
      <label>{t("ai.description")}
        <textarea ref={description} rows={3} value={input} placeholder={t("ai.example")} disabled={busy}
          onChange={e => setInput(e.currentTarget.value)} />
      </label>
      <input type="file" hidden ref={picker} accept={Array.from(formats.keys()).join(",")}
        onChange={e => choose(e.currentTarget)} />
      {Platform.isMobile && <input type="file" hidden ref={camera} capture="environment"
        accept="image/jpeg,image/png,image/webp" onChange={e => choose(e.currentTarget)} />}
      <ReceiptPreview app={app} value={original?.path ?? file ?? ""} />
      <div className="accounting-ai-file">
        <small>{t("receipt.drop")}</small>
        {file || original ? <><span>{original?.path ?? file?.name}</span><button disabled={busy} onClick={() => { setOriginal(undefined); setFile(undefined); }}>{t("ai.remove")}</button></>
          : <>
            <button disabled={busy} onClick={() => picker.current?.click()}>{t("ai.attach")}</button>
            {Platform.isMobile && <button disabled={busy} onClick={() => camera.current?.click()}>{t("receipt.camera")}</button>}
          </>}
      </div>
      <small>{t(choice?.provider.id === "local-llm-hub" ? "ai.localFormats" : "ai.formats")} {file && t("receipt.save")}</small>
      <p>{tFormat("ai.privacy", choice ? providerName(choice.provider) : t("ai.selectedPlugin"))}</p>
      {decisions && (file || original) && <label className="accounting-decision-toggle">
        <input type="checkbox" checked={classify} disabled={busy} onChange={e => setClassify(e.currentTarget.checked)} />
        <span>{tFormat("decision.receipt", decisions.label)}</span>
      </label>}
      {error && <div role="alert">{error}</div>}
      <div className="accounting-ai-actions">
        <button onClick={close}>{t("cancel")}</button>
        <button className="mod-cta" disabled={busy || !choice || (!file && !original && !input.trim())} onClick={() => void generate()}>
          {busy ? t("ai.generating") : t("ai.generate")}
        </button>
      </div>
    </div>
  );
}
