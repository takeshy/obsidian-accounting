import { expect, it, vi } from "vitest";
import type { Plugin } from "obsidian";
import { LlmHubConnection, type LlmHub } from "./llmHub";

it("discovers existing and newly enabled adapters and ignores stale cleanup on reload", () => {
  const hub: LlmHub = { id: "llm-hub", protocolVersion: 1, listModels: vi.fn(), streamText: vi.fn() };
  const events = new Map<string, (value: unknown) => void>();
  const workspace = {
    on: (name: string, fn: (value: unknown) => void) => events.set(name, fn),
    trigger: (name: string, receiver: { registerIntegration: (value: LlmHub) => void }) => {
      expect(name).toBe("discussion-hub:ready");
      receiver.registerIntegration(hub);
    },
  };
  const connection = new LlmHubConnection();
  const notify = vi.fn();
  const unsubscribe = connection.subscribe(notify);
  expect(connection.snapshot()).toBeUndefined();
  connection.connect({ app: { workspace }, registerEvent: vi.fn() } as unknown as Plugin);
  expect(connection.snapshot()).toBe(hub);
  const register = events.get("discussion-hub:register-integration")!;
  const remove = events.get("discussion-hub:unregister-integration")!;
  register({ ...hub, id: "another-plugin" });
  register({ ...hub, protocolVersion: 2 });
  register({ ...hub, streamText: undefined });
  register(hub);
  expect(notify).toHaveBeenCalledTimes(1);
  const next = { ...hub };
  register(next);
  remove({ id: hub.id, integration: hub });
  expect(connection.snapshot()).toBe(next);
  remove({ id: next.id, integration: next });
  expect(connection.snapshot()).toBeUndefined();
  unsubscribe();
  register(hub);
  expect(notify).toHaveBeenCalledTimes(3);
  expect(hub.streamText).not.toHaveBeenCalled();
  expect(hub.listModels).not.toHaveBeenCalled();
});
