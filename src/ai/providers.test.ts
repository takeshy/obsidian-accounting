import { expect, it, vi } from "vitest";
import type { Plugin } from "obsidian";
import { AiProviders, usableModel, type AiProvider } from "./providers";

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

it("keeps LLM Hub and Gemini Helper side by side", () => {
  const hub: AiProvider = { id: "llm-hub", protocolVersion: 1, listModels: vi.fn(), streamText: vi.fn() };
  const gemini: AiProvider = { id: "gemini-helper", protocolVersion: 1, listModels: vi.fn(), streamText: vi.fn() };
  const { connection, register, remove } = setup([gemini]);
  expect(connection.snapshot()).toEqual([gemini]);
  register(hub);
  expect(connection.snapshot()).toEqual([hub, gemini]);
  remove({ id: hub.id, integration: hub });
  expect(connection.snapshot()).toEqual([gemini]);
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
