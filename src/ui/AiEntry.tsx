import * as React from "preact/compat";
import { createRoot } from "preact/compat/client";
import { App, Modal, Platform, arrayBufferToBase64 } from "obsidian";
import { Draft, JournalContext, requestDraft } from "../ai/journal";
import { AiProvider, Model, Receipt, providerName, usableModel } from "../ai/providers";
import { t } from "../i18n";
import { Icon } from "./Icon";

interface Props {
  providers: AiProvider[];
  context: JournalContext;
  onDraft: (draft: Draft) => void;
}

export function AiEntry({ app, providers, context, onDraft }: Props & { app: App }) {
  const modal = React.useRef<Modal | null>(null);
  React.useLayoutEffect(() => () => modal.current?.close(),
    [providers, context.accounts, context.currency, context.start, context.end]);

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
    root.render(<AiForm providers={providers} context={context} close={() => dialog.close()} onDraft={draft => {
      dialog.close();
      onDraft(draft);
    }} />);
  }
  return (
    <button className="accounting-btn accounting-ai-entry" onClick={open}>
      <Icon name="sparkles" />{t("ai.title")}
    </button>
  );
}

const formats = new Map([
  ["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"], ["application/pdf", "pdf"],
]);

async function readReceipt(file: File): Promise<Receipt> {
  const extension = formats.get(file.type);
  if (!extension || !file.size || file.size > 10 * 1024 * 1024) throw new Error(t("ai.fileError"));
  return {
    name: "receipt." + extension, mimeType: file.type, type: extension === "pdf" ? "pdf" : "image",
    data: arrayBufferToBase64(await file.arrayBuffer()),
  };
}

interface Choice { provider: AiProvider; model: Model; label: string }

function AiForm({ providers, context, onDraft, close }: Props & { close: () => void }) {
  const [models, setModels] = React.useState<Choice[]>();
  const [model, setModel] = React.useState("");
  const [input, setInput] = React.useState("");
  const [file, setFile] = React.useState<File>();
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const picker = React.useRef<HTMLInputElement>(null);
  const request = React.useRef<AbortController | null>(null);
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
      if (available.length === 1) setModel("0");
    });
    return () => {
      mounted = false;
      request.current?.abort();
    };
  }, [providers]);

  async function generate() {
    if (!model || request.current || (!file && !input.trim())) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      const receipt = file && await readReceipt(file);
      const choice = models?.[Number(model)];
      if (!choice) return;
      const draft = await requestDraft(choice.provider, choice.model.id, context, input, receipt, controller.signal);
      if (!controller.signal.aborted) onDraft(draft);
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
    <div className="accounting-ai">
      <label>{t("ai.model")}
        <select value={model} disabled={busy || !models?.length} onChange={e => setModel(e.currentTarget.value)}>
          <option value="">{models ? t("ai.select") : t("ai.loading")}</option>
          {models?.map((m, i) => <option key={`${m.provider.id}:${m.model.id}`} value={String(i)}>{m.label}</option>)}
        </select>
      </label>
      {models?.length === 0 && <div role="alert">{t("ai.noModels")}</div>}
      <label>{t("ai.description")}
        <textarea rows={3} value={input} placeholder={t("ai.example")} disabled={busy}
          onChange={e => setInput(e.currentTarget.value)} />
      </label>
      <input type="file" hidden ref={picker} accept={Array.from(formats.keys()).join(",")}
        onChange={e => {
          const selected = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (!selected) return;
          setFile(selected);
          setError("");
        }} />
      <div className="accounting-ai-file">
        {file ? <><span>{file.name}</span><button disabled={busy} onClick={() => setFile(undefined)}>{t("ai.remove")}</button></>
          : <button disabled={busy} onClick={() => picker.current?.click()}>{t("ai.attach")}</button>}
      </div>
      <small>{t("ai.formats")}</small>
      <p>{t("ai.privacy")}</p>
      {error && <div role="alert">{error}</div>}
      <div className="accounting-ai-actions">
        <button onClick={close}>{t("cancel")}</button>
        <button className="mod-cta" disabled={busy || !model || (!file && !input.trim())} onClick={() => void generate()}>
          {busy ? t("ai.generating") : t("ai.generate")}
        </button>
      </div>
    </div>
  );
}
