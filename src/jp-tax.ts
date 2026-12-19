import { localDate } from "./format";
import { unzipSync } from "fflate";
import { requestUrl, type App, type TFile } from "obsidian";
import { validateOntology } from "onto-ts";
import { JP_TAX_PREFIX } from "./core/rule-entry";
import { subjectConcepts } from "./core/rule-check";

const repo = "takeshy/jp-tax-okf";
const assetName = "jp-tax-okf-ontology.zip";
const folder = "jp-tax-okf";
const ontology = folder + "/ontology.md";
const maxZip = 4 * 1024 * 1024;
const maxText = 12 * 1024 * 1024;
const releaseTag = /^ontology-v\d{1,8}\.\d{1,8}\.\d{1,8}$/;

// Only remember checksums of distributed files. No note content is stored in preferences.
export interface JpTaxInstallation {
  tag: string;
  checkedAt?: string;
  hashes: Record<string, string>;
}

async function sha256(data: ArrayBuffer) {
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, "0")).join("");
}

function unpack(bytes: ArrayBuffer) {
  const seen = new Set<string>();
  let total = 0;
  const files = unzipSync(new Uint8Array(bytes), {
    filter({ name, originalSize }) {
      total += originalSize;
      if (!/^jp-tax-okf\/(?:(?:index|log|ontology)\.md|LICENSE|sources\/[a-z0-9-]+\.md)$/.test(name)
          || seen.has(name) || seen.size >= 256 || !originalSize || total > maxText) {
        throw new Error("配布 ZIP に想定外のファイルがあります。");
      }
      seen.add(name);
      return true;
    },
  });
  const decode = new TextDecoder("utf-8", { fatal: true });
  const texts = new Map(Object.entries(files).map(([path, data]) => [path, decode.decode(data)]));
  const result = validateOntology(texts.get(ontology) ?? "", { lang: "ja" });
  if (!result.ok || result.schema.prefix !== JP_TAX_PREFIX || !subjectConcepts(result.schema).length
      || !result.schema.sources.size || !["index.md", "log.md", "LICENSE"].every(name => texts.has(folder + "/" + name))) {
    throw new Error("jp-tax-okf の定義または配布ファイルが不正です。");
  }
  for (const { resource } of result.schema.sources.values()) {
    if (!resource?.startsWith("/sources/") || !texts.has(folder + resource)) {
      throw new Error("配布 ZIP に必要な出典がありません。");
    }
  }
  return texts;
}

async function get(url: string) {
  const response = await requestUrl({ url, throw: false }).catch(() => {
    throw new Error("GitHub に接続できません。通信環境を確認してください。");
  });
  if (response.status !== 200) {
    throw new Error(`GitHub から取得できません（HTTP ${response.status}）。時間をおいて再試行してください。`);
  }
  return response;
}

async function download(installed?: string) {
  const response = await get(`https://api.github.com/repos/${repo}/releases/latest`);
  const release = response.json as {
    tag_name: string; draft: boolean; prerelease: boolean;
    assets: { name: string; size: number; digest: string }[];
  };
  const tag = release.tag_name;
  const asset = release.assets?.find(a => a.name === assetName);
  if (release.draft || release.prerelease || typeof tag !== "string" || !releaseTag.test(tag) || !asset ||
      !(asset.size > 0 && asset.size <= maxZip) || !/^sha256:[0-9a-f]{64}$/.test(asset.digest)) {
    throw new Error("GitHub の最新リリースに対応する配布 ZIP が見つかりません。");
  }
  if (installed && tag.localeCompare(installed, "en", { numeric: true }) < 0) {
    throw new Error("取得した版が導入済みの版より古いため、更新を中止しました。");
  }
  const zip = await get(`https://github.com/${repo}/releases/download/${tag}/${assetName}`);
  const data = zip.arrayBuffer;
  if (data.byteLength !== asset.size || "sha256:" + await sha256(data) !== asset.digest) {
    throw new Error("配布 ZIP が GitHub のファイル情報と一致しません。");
  }
  return { tag, texts: unpack(data) };
}

function conflict(path: string) {
  return new Error(`「${path}」の内容が配布版と異なります。上書きせずに中止しました。編集したファイルを別の場所に移してから再試行してください。`);
}

interface Change {
  path: string;
  text: string;
  existing?: { file: TFile; before: string };
}

/** Validate every destination before writing. Publish the definition after its sources. */
async function install(app: App, previous: JpTaxInstallation | undefined,
  remember: (record: JpTaxInstallation) => Promise<void>) {
  const { vault } = app;
  const { tag, texts } = await download(previous?.tag);
  const hashes: Record<string, string> = {};
  const changes: Change[] = [];
  const digest = (text: string) => sha256(new TextEncoder().encode(text.replace(/\r\n/g, "\n")).buffer);
  for (const [path, text] of texts) {
    hashes[path] = await digest(text);
    const file = vault.getFileByPath(path);
    if (!file) {
      if (vault.getAbstractFileByPath(path)) throw conflict(path);
      changes.push({ path, text });
      continue;
    }
    if (file.stat.size > maxText) throw conflict(path);
    const before = await vault.read(file);
    const actual = await digest(before);
    if (actual === hashes[path]) continue;
    if (actual !== previous?.hashes?.[path]) throw conflict(path);
    changes.push({ path, text, existing: { file, before } });
  }
  const record = { tag, hashes, checkedAt: localDate() };
  if (!changes.length && previous?.tag === tag) {
    if (previous.checkedAt !== record.checkedAt) await remember(record);
    return { record, changed: false };
  }

  const undo: (() => Promise<void>)[] = [];
  const replace = async (file: TFile, path: string, before: string, after: string) => {
    if (vault.getFileByPath(path) !== file) throw conflict(path);
    await vault.process(file, current => {
      if (current !== before) throw conflict(path);
      return after;
    });
  };
  try {
    for (const path of [folder, folder + "/sources"]) {
      if (!vault.getFolderByPath(path)) await vault.createFolder(path);
    }
    changes.sort((a, b) => Number(a.path === ontology) - Number(b.path === ontology));
    for (const { path, text, existing } of changes) {
      if (existing) {
        const { file, before } = existing;
        await replace(file, path, before, text);
        undo.push(() => replace(file, path, text, before));
      } else {
        const file = await vault.create(path, text);
        undo.push(async () => {
          if (vault.getFileByPath(path) !== file || await vault.read(file) !== text) throw conflict(path);
          await app.fileManager.trashFile(file);
        });
      }
    }
    await remember(record);
  } catch (error) {
    let failed = false;
    for (const restore of undo.reverse()) {
      try { await restore(); } catch { failed = true; }
    }
    if (failed) throw new Error("更新を中止しました。復元できなかったファイルがあるため、jp-tax-okf フォルダを確認してください。");
    throw error;
  }
  return { record, changed: true };
}

/** Share one operation even when the user reopens settings during a download. */
export class JpTaxInstaller {
  constructor(private app: App, private current: JpTaxInstallation | undefined,
    private remember: (record: JpTaxInstallation) => Promise<void>) {}

  get file() { return this.app.vault.getFileByPath(ontology); }
  get version() { return this.file && this.current?.tag.replace(/^ontology-/, ""); }
  get checkedAt() { return this.file && this.current?.checkedAt; }
  private listeners = new Set<() => void>();
  subscribe = (callback: () => void) => {
    this.listeners.add(callback);
    return () => { this.listeners.delete(callback); };
  };
  snapshot = () => this.pending;
  pending?: Promise<string>;

  update() {
    if (this.pending) return this.pending;
    this.pending = install(this.app, this.current, this.remember).then(({ record, changed }) => {
      this.current = record;
      return changed ? `${this.version} を取り込みました。` : `${this.version} は最新です。`;
    }).finally(() => {
      this.pending = undefined;
      this.listeners.forEach(listener => listener());
    });
    this.listeners.forEach(listener => listener());
    return this.pending;
  }
}
