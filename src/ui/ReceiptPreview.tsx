import * as React from "preact/compat";
import type { App } from "obsidian";
import { t } from "../i18n";
import { receiptExtension, receiptMime, type Attachment } from "../receipts";

/** Ignore text-only pastes and drags so they still reach the editor. */
export function receiptEvents(attach: (file: File) => void, error: (error: Error) => void, disabled: boolean) {
  function receive(event: DragEvent | ClipboardEvent, data: DataTransfer | null) {
    if (!data?.files.length) return;
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    if (data.files.length !== 1) return error(new Error(t("receipt.one")));
    try {
      const file = data.files[0];
      receiptExtension(file);
      attach(file);
    } catch (err) { error(err instanceof Error ? err : new Error(t("ai.fileError"))); }
  }
  return {
    onDragOver(e: DragEvent) {
      if (e.dataTransfer?.types.includes("Files")) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    onDrop: (e: DragEvent) => receive(e, e.dataTransfer),
    onPaste: (e: ClipboardEvent) => receive(e, e.clipboardData),
  };
}

export function ReceiptPreview({ app, value }: { app: App; value: Attachment }) {
  const [url, setUrl] = React.useState("");
  const [large, setLarge] = React.useState(false);
  React.useLayoutEffect(() => {
    setLarge(false);
    setUrl("");
    if (!value) return;
    if (typeof value === "string" || "move" in value) {
      const file = typeof value === "string" ? app.vault.getFileByPath(value) : value.source;
      if (file && receiptMime(file.extension)?.startsWith("image/") && file.stat.size <= 10 * 1024 * 1024)
        setUrl(app.vault.getResourcePath(file));
      return;
    }
    if (value.type.startsWith("image/")) {
      const blob = URL.createObjectURL(value);
      setUrl(blob);
      return () => URL.revokeObjectURL(blob);
    }
  }, [app, value]);
  return url ? <button type="button" className="accounting-preview" aria-expanded={large}
    aria-label={t("receipt.preview")} title={t("receipt.preview")} onClick={() => setLarge(!large)}>
    <img src={url} alt={t("txn.document")} />
  </button> : null;
}
