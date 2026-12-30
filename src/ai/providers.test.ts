import { expect, it, vi } from "vitest";
import type { Plugin } from "obsidian";
import { AiProviders, providerName, usableModel, type AiProvider } from "./providers";

function setup(existing: AiProvider[]) {
  const events = new Map<string, (value: unknown) => void>();
  const workspace = {
    on: (name: string, fn: (value: unknown) => void) => events.set(name, fn),
    trigger: (name: string, receiver: { registerIntegration: (value: AiProvider) => void }) => {
      expect(name).toBe("discussion-hub:ready");
      existing.forEach(provider => receiver.registerIntegration(provider));
    },
  };
  const connection = new AiProviders();
  const notify = vi.fn();
  const unsubscribe = connection.subscribe(notify);
  connection.connect({ app: { workspace }, registerEvent: vi.fn() } as unknown as Plugin);
  return {
    connection, notify, unsubscribe,
    register: events.get("discussion-hub:register-integration")!,
    remove: events.get("discussion-hub:unregister-integration")!,
  };
}

it("discovers existing and newly enabled adapters and ignores stale cleanup on reload", () => {
  const hub: AiProvider = { id: "llm-hub", protocolVersion: 1, listModels: vi.fn(), streamText: vi.fn() };
  const { connection, notify, unsubscribe, register, remove } = setup([hub]);
  expect(connection.snapshot()).toEqual([hub]);
  register({ ...hub, id: "another-plugin" });
  register({ ...hub, protocolVersion: 2 });
  register({ ...hub, streamText: undefined });
  register(hub);
  expect(notify).toHaveBeenCalledTimes(1);
  const next = { ...hub };
  register(next);
  remove({ id: hub.id, integration: hub });
  expect(connection.snapshot()).toEqual([next]);
  remove({ id: next.id, integration: next });
  expect(connection.snapshot()).toEqual([]);
  unsubscribe();
  register(hub);
  expect(notify).toHaveBeenCalledTimes(3);
  expect(hub.streamText).not.toHaveBeenCalled();
  expect(hub.listModels).not.toHaveBeenCalled();
});

it("keeps both Hub plugins and Gemini Helper independent across load and unload", () => {
  const hub: AiProvider = { id: "llm-hub", protocolVersion: 1, listModels: vi.fn(), streamText: vi.fn() };
  const local: AiProvider = { ...hub, id: "local-llm-hub" };
  const gemini: AiProvider = { id: "gemini-helper", protocolVersion: 1, listModels: vi.fn(), streamText: vi.fn() };
  const { connection, register, remove } = setup([gemini, local]);
  expect(connection.snapshot()).toEqual([local, gemini]);
  register(hub);
  expect(connection.snapshot().map(providerName)).toEqual(["LLM Hub", "Local LLM Hub", "Gemini Helper"]);
  remove({ id: hub.id, integration: hub });
  expect(connection.snapshot()).toEqual([local, gemini]);
  remove({ id: local.id, integration: local });
  expect(connection.snapshot()).toEqual([gemini]);
  register(local);
  expect(connection.snapshot()).toEqual([local, gemini]);
});

it("accepts native Local LLM Hub IDs only on desktop", () => {
  const local = { id: "local-llm-hub" } as AiProvider;
  for (const id of ["llama3.2-vision:11b", "qwen/qwen3-vl-4b", "local-model"]) {
    expect(usableModel(local, { id, name: id }, false)).toBe(true);
    expect(usableModel(local, { id, name: id }, true)).toBe(false);
  }
  for (const id of ["", "  ", "cli:codex"]) expect(usableModel(local, { id, name: id }, false)).toBe(false);
});

it("separates chat and decision discovery and discards outdated settings and unloaded hosts", async () => {
  const list = vi.fn<NonNullable<AiProvider["listDecisionModels"]>>();
  const request = vi.fn<NonNullable<AiProvider["requestDecisions"]>>().mockResolvedValue({ answers: {} });
  const hub: AiProvider = {
    id: "llm-hub", protocolVersion: 1, listModels: vi.fn(), streamText: vi.fn(),
    listDecisionModels: list, requestDecisions: request,
  };
  let late!: (value: { id: string; name: string }[]) => void;
  list.mockImplementationOnce(() => new Promise(resolve => { late = resolve; }));
  const { connection, register, remove } = setup([hub]);
  const model = { id: "jev:typesafe", name: "Jev · TypeSafe" };
  list.mockResolvedValue([model, model]);
  register(hub);
  await Promise.resolve();
  late([{ id: "old", name: "Retired" }]);
  await Promise.resolve();
  expect(connection.decisionSnapshot()).toHaveLength(1);
  const [selected] = connection.decisionSnapshot();
  expect(selected.name).toBe("Jev · TypeSafe (LLM Hub)");
  const data = { modelId: model.id, input: "x", questions: {}, abortSignal: new AbortController().signal };
  await selected.requestDecisions(data);
  expect(request).toHaveBeenCalledWith(data);
  expect(hub.streamText).not.toHaveBeenCalled();
  list.mockRejectedValueOnce(new Error("unavailable"));
  register(hub);
  await Promise.resolve();
  expect(connection.decisionSnapshot()).toEqual([]);
  expect(connection.snapshot()).toEqual([hub]);
  register(hub);
  remove({ integration: hub });
  await Promise.resolve();
  expect(connection.decisionSnapshot()).toEqual([]);
  await expect(selected.requestDecisions(data)).rejects.toThrow();
  expect(request).toHaveBeenCalledTimes(1);
});

it("offers chat models only, and LLM Hub local models only on desktop", () => {
  const hub = { id: "llm-hub" } as AiProvider;
  const gemini = { id: "gemini-helper" } as AiProvider;
  const model = (id: string) => ({ id, name: id });
  expect(usableModel(hub, model("api:gemini-2.5-flash"), true)).toBe(true);
  expect(usableModel(hub, model("local-llm:qwen"), false)).toBe(true);
  expect(usableModel(hub, model("local-llm:qwen"), true)).toBe(false);
  expect(usableModel(hub, model("cli:claude"), false)).toBe(false);
  expect(usableModel(gemini, model("gemini-2.5-flash"), true)).toBe(true);
});
