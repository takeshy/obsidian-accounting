import { createHash } from "node:crypto";
import { zipSync, strToU8 } from "fflate";
import { ontologyDocument } from "onto-ts";
import type { App } from "obsidian";
import { beforeEach, expect, it, vi } from "vitest";
import { JP_TAX_PREFIX } from "./core/rule-entry";
import { JpTaxInstaller, type JpTaxInstallation } from "./jp-tax";

const request = vi.hoisted(() => vi.fn());
vi.mock("obsidian", () => ({ requestUrl: request }));
beforeEach(() => { request.mockReset(); });

const note = "jp-tax-okf/ontology.md";
const source = "jp-tax-okf/sources/rule.md";
const definition = ontologyDocument({
  format: "onto-schema/1",
  prefix: JP_TAX_PREFIX,
  sources: { rule: { title: "例", resource: "/sources/rule.md" } },
  properties: { yen: { type: "integer", functional: true } },
  concepts: {
    Example: { equivalentTo: [{ op: "dataSome", property: "yen", range: { gt: 0 } }], sources: ["rule"] },
  },
});
const original: Record<string, string> = {
  [note]: definition, [source]: "出典\n", "jp-tax-okf/log.md": "log",
  "jp-tax-okf/LICENSE": "CC", "jp-tax-okf/index.md": "index",
};
const revised = { ...original, [note]: definition + "\n更新", [source]: "新しい出典" };

function release(files = original, version = "1.0.0", invalidDigest = false) {
  const bytes = zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)])));
  const digest = createHash("sha256").update(bytes).digest("hex");
  request.mockResolvedValueOnce({ status: 200, json: {
    tag_name: "ontology-v" + version, draft: false, prerelease: false, assets: [{
      name: "jp-tax-okf-ontology.zip", size: bytes.length, digest: "sha256:" + (invalidDigest ? "0".repeat(64) : digest),
    }],
  } }).mockResolvedValueOnce({ status: 200, arrayBuffer: bytes.slice().buffer });
}

function fixture() {
  const files = new Map<string, { path: string; text: string; stat: { size: number } }>();
  const folders = new Set<string>();
  const put = (path: string, text: string) => {
    const file = { path, text, stat: { size: text.length } };
    files.set(path, file);
    folders.add(path.slice(0, path.lastIndexOf("/")));
    return file;
  };
  const process = vi.fn(async (file: { text: string }, fn: (text: string) => string) => {
    file.text = fn(file.text);
    return file.text;
  });
  const create = vi.fn(async (path: string, text: string) => {
    if (files.has(path)) throw Error("existing");
    return put(path, text);
  });
  const app = {
    vault: {
      getFileByPath: (path: string) => files.get(path),
      getAbstractFileByPath: (path: string) => files.get(path) || folders.has(path),
      getFolderByPath: (path: string) => folders.has(path),
      createFolder: async (path: string) => folders.add(path),
      read: async (file: { text: string }) => file.text, create, process,
    },
    fileManager: { trashFile: async (file: { path: string }) => files.delete(file.path) },
  } as unknown as App;
  const remember = vi.fn(async (_record: JpTaxInstallation) => {});
  const open = (saved?: JpTaxInstallation) => new JpTaxInstaller(app, saved, remember);
  return { installer: open(), open, files, folders, put, process, create, remember };
}

it("only requests the published bundle on demand, writes the rule last and coalesces clicks", async () => {
  const { installer, files, create, remember } = fixture();
  expect(request).not.toHaveBeenCalled();
  release();
  const pending = installer.update();
  expect(installer.update()).toBe(pending);
  expect(await pending).toContain("v1.0.0");
  expect(request.mock.calls.map(([r]) => r.url)).toEqual([
    "https://api.github.com/repos/takeshy/jp-tax-okf/releases/latest",
    "https://github.com/takeshy/jp-tax-okf/releases/download/ontology-v1.0.0/jp-tax-okf-ontology.zip",
  ]);
  expect(files.get(source)?.text).toBe(original[source]);
  expect(create.mock.calls.at(-1)?.[0]).toBe(note);
  expect(remember.mock.calls[0][0].hashes[note]).toMatch(/^[a-f0-9]{64}$/);
  expect(installer.pending).toBeUndefined();
});

it("refreshes the last successful check once per day without rewriting notes and notifies open panels", async () => {
  const { installer, open, remember, process } = fixture();
  release();
  await installer.update();
  const restored = open({ ...remember.mock.calls[0][0], checkedAt: "2000-01-01" });
  const onChange = vi.fn();
  const unsubscribe = restored.subscribe(onChange);
  release();
  await restored.update();
  expect(restored.checkedAt).toBe(installer.checkedAt);
  expect(onChange).toHaveBeenCalledTimes(2);
  unsubscribe();
  release();
  await restored.update();
  expect(onChange).toHaveBeenCalledTimes(2);
  expect(remember).toHaveBeenCalledTimes(2);
  expect(process).not.toHaveBeenCalled();
});

it("adopts an identical manually extracted bundle, updates across restarts and repairs missing files", async () => {
  const { installer, open, files, put, create, process, remember } = fixture();
  for (const [path, text] of Object.entries(original)) put(path, text.replace(/\n/g, "\r\n"));
  put("jp-tax-okf/my-note.md", "keep");
  release();
  await installer.update();
  expect(create).not.toHaveBeenCalled();
  expect(process).not.toHaveBeenCalled();
  const next = open(remember.mock.calls[0][0]);
  release();
  expect(await next.update()).toContain("最新");
  expect(remember).toHaveBeenCalledTimes(1);
  release(revised, "1.10.0");
  await next.update();
  expect(next.version).toBe("v1.10.0");
  expect(files.get(source)?.text).toBe(revised[source]);
  expect(files.get("jp-tax-okf/my-note.md")?.text).toBe("keep");
  expect(process).toHaveBeenCalledTimes(2);
  files.delete(source);
  release(revised, "1.10.0");
  await next.update();
  expect(files.has(source)).toBe(true);
  release(original, "1.9.0");
  await expect(next.update()).rejects.toThrow("古い");
});

it("refuses to replace an unrelated file or any local edit before writing", async () => {
  const { installer, put, files, create, process } = fixture();
  put(note, "自分の定義");
  release();
  await expect(installer.update()).rejects.toThrow(note);
  expect(create).not.toHaveBeenCalled();
  files.clear();
  release();
  await installer.update();
  files.get(source)!.text = "手元の編集";
  release(revised, "2.0.0");
  await expect(installer.update()).rejects.toThrow(source);
  expect(process).not.toHaveBeenCalled();
  expect(files.get(note)?.text).toBe(definition);
  expect(installer.version).toBe("v1.0.0");
});

it("restores prior sources if the definition changes mid-update", async () => {
  const { installer, files, process } = fixture();
  release();
  await installer.update();
  process.mockImplementationOnce(async (file, change) => {
    files.get(note)!.text = "同時編集";
    return file.text = change(file.text);
  });
  release(revised, "1.1.0");
  await expect(installer.update()).rejects.toThrow(note);
  expect(files.get(source)?.text).toBe(original[source]);
  expect(files.get(note)?.text).toBe("同時編集");
});

it("rolls back only the files created for a failed install, and allows retry", async () => {
  const { installer, files, remember, put } = fixture();
  put(source, original[source]);
  remember.mockRejectedValueOnce(new Error("save failed"));
  release();
  await expect(installer.update()).rejects.toThrow("save failed");
  expect([...files.keys()]).toEqual([source]);
  release();
  await installer.update();
  expect(installer.version).toBe("v1.0.0");
});

it("leaves the vault untouched on HTTP or digest failures", async () => {
  const { installer, folders } = fixture();
  request.mockResolvedValueOnce({ status: 403 });
  await expect(installer.update()).rejects.toThrow("403");
  release(original, "1.0.0", true);
  await expect(installer.update()).rejects.toThrow("一致しません");
  expect(folders.size).toBe(0);
});

it.each([
  ["out-of-folder", { ...original, "other/x.md": "x" }],
  ["unrelated file", { ...original, "jp-tax-okf/data.js": "x" }],
  ["invalid ontology", { ...original, [note]: "broken" }],
  ["unrelated ontology", { ...original, [note]: definition.split(JP_TAX_PREFIX).join("https://example.org/other#") }],
  ["missing source", Object.fromEntries(Object.entries(original).filter(([name]) => name !== source))],
] as const)("rejects %s before creating files", async (_name, files) => {
  const { installer, folders } = fixture();
  release(files);
  await expect(installer.update()).rejects.toThrow();
  expect(folders.size).toBe(0);
});
