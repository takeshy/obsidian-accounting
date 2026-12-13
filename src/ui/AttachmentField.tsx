import * as React from "preact/compat";
import { type App, FuzzySuggestModal, type TFile } from "obsidian";
import { notifyError } from "./notice";
import { formats, receiptExtension, type Attachment } from "../receipts";
import { t } from "../i18n";
import { Icon } from "./Icon";

class AttachmentPicker extends FuzzySuggestModal<TFile> {
  constructor(app: App, private choose: (file: TFile) => void) {
    super(app);
    this.setPlaceholder(t("attachment.search"));
  }
  getItems() { return this.app.vault.getFiles().filter(file => !/\.(beancount|bean|ledger)$/i.test(file.path)); }
  getItemText(file: TFile) { return file.path; }
  onChooseItem(file: TFile) { this.choose(file); }
}

interface Props {
  app: App;
  moveDefault: boolean;
  rememberMove: (move: boolean) => void;
  value: Attachment;
  onChange: (value: Attachment) => void;
  disabled: boolean;
}

export function AttachmentField({ app, value, onChange, disabled, moveDefault, rememberMove }: Props) {
  const input = React.useRef<HTMLInputElement>(null);

  const picked = typeof value !== "string" && "move" in value ? value : undefined;

  function upload(element: HTMLInputElement) {
    const file = element.files?.[0];
    element.value = "";
    if (!file || disabled) return;
    try {
      receiptExtension(file);
      onChange(file);
    } catch (error) { notifyError(error); }
  }

  return <div className="accounting-attachment" role="group" aria-label={t("txn.document")}>
    <span>{t("txn.document")}</span>
    {value && <div className="accounting-receipt">
      <div>
        <strong>{typeof value === "string" ? value : "move" in value ? value.path : value.name}</strong>
        {!picked && <small>{t(typeof value === "string" ? "attachment.link" : "receipt.save")}</small>}
      </div>
      <button type="button" className="accounting-link" disabled={disabled}
        onClick={() => onChange("")}>{t("attachment.remove")}</button>
    </div>}
    {picked && <label>
      <input type="checkbox" checked={picked.move} disabled={disabled} onChange={e => {
        const move = e.currentTarget.checked;
        onChange({ ...picked, move });
        rememberMove(move);
      }} />
      {" "}{t("attachment.move")}
    </label>}
    <div className="accounting-actions">
      <button type="button" className="accounting-btn accounting-btn-sm" disabled={disabled}
        onClick={() => new AttachmentPicker(app, source =>
          onChange({ source, path: source.path, move: moveDefault })).open()}>
        <Icon name="search" />{t("attachment.pick")}
      </button>
      <button type="button" className="accounting-btn accounting-btn-sm" disabled={disabled}
        onClick={() => input.current?.click()}>
        <Icon name="upload" />{t("attachment.upload")}
      </button>
      <input type="file" hidden ref={input} disabled={disabled} accept={[...formats.keys()].join(",")}
        onChange={e => upload(e.currentTarget)} />
    </div>
    <small>{t("attachment.types")}</small>
  </div>;
}
