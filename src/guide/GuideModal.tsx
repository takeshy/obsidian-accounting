import * as React from "preact/compat";
import { createRoot } from "preact/compat/client";
import { App, Modal } from "obsidian";
import { getLanguage, t } from "../i18n";
import { Icon } from "../ui/Icon";
import { Chapter, chapters } from "./chapters";

export class GuideModal extends Modal {
  private root?: ReturnType<typeof createRoot>;
  private preview?: Modal;

  constructor(app: App, private readonly onDismiss: () => void) {
    super(app);
  }

  onOpen() {
    this.modalEl.addClass("accounting-guide-modal");
    this.setTitle(`Accounting · ${t("guide.title")}`);
    this.root = createRoot(this.contentEl);
    this.root.render(<Guide zoom={chapter => this.zoom(chapter)} close={() => this.close()} />);
  }

  private zoom(chapter: Chapter) {
    const preview = new Modal(this.app);
    preview.modalEl.addClass("accounting-guide-preview");
    preview.setTitle(chapter.topic);
    preview.contentEl.createEl("img", { attr: { src: chapter.image, alt: chapter.alt } });
    preview.onClose = () => { this.preview = undefined; };
    this.preview = preview;
    preview.open();
  }

  onClose() {
    this.preview?.close();
    this.root?.unmount();
    this.root = undefined;
    this.onDismiss();
  }
}

function Guide({ zoom, close }: { zoom: (chapter: Chapter) => void; close: () => void }) {
  const topics = chapters[getLanguage()];
  const [index, select] = React.useState(0);
  const chapter = topics[index];
  const last = index === topics.length - 1;
  const current = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    current.current?.scrollIntoView({ block: "nearest" });
  }, [index]);

  return (
    <div className="accounting-guide">
      <nav aria-label={t("guide.contents")}>
        <strong>{t("guide.contents")}</strong>
        {topics.map(({ topic }, i) => (
          <button key={topic} ref={index === i ? current : undefined}
            aria-current={index === i ? "page" : undefined} onClick={() => select(i)}>
            <span>{String(i + 1).padStart(2, "0")}</span>{topic}
          </button>
        ))}
      </nav>
      <select aria-label={t("guide.contents")} value={index} onChange={e => select(Number(e.currentTarget.value))}>
        {topics.map(({ topic }, i) => <option key={topic} value={i}>{i + 1}. {topic}</option>)}
      </select>
      <article key={index}>
        <h2>{chapter.heading}</h2>
        <div className={chapter.wide ? "accounting-guide-wide" : "accounting-guide-split"}>
          <div>
            <ol>{chapter.steps.map(step => <li key={step}>{step}</li>)}</ol>
            <p>{chapter.tip}</p>
          </div>
          <button className="accounting-guide-shot" onClick={() => zoom(chapter)}>
            <img src={chapter.image} alt={chapter.alt} />
            <span><Icon name="zoom" />{t("guide.zoom")}</span>
          </button>
        </div>
      </article>
      <footer>
        <button disabled={index === 0} onClick={() => select(index - 1)}>{t("guide.back")}</button>
        <span aria-live="polite">{index + 1} / {topics.length} · {chapter.topic}</span>
        <button className="mod-cta" onClick={last ? close : () => select(index + 1)}>
          {last ? t("close") : t("guide.next")}{!last && <Icon name="next" />}
        </button>
      </footer>
    </div>
  );
}
