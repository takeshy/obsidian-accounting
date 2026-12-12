import type { EventRef, Plugin } from "obsidian";

// LLM Hub publishes its attachment-capable v1 adapter on these workspace events.
// It does so even when Discussion Hub isn't installed.
export interface Model { id: string; name: string }
export interface Receipt { name: string; mimeType: string; type: "image" | "pdf"; data: string }
export interface LlmHub {
  id: "llm-hub";
  protocolVersion: 1;
  listModels(): Promise<Model[]>;
  streamText(request: {
    modelId: string;
    messages: { role: "user"; content: string; attachments?: Receipt[] }[];
    systemPrompt: string;
    abortSignal: AbortSignal;
    onChunk(text: string): void;
  }): Promise<void>;
}

interface HubEvents {
  on(name: "discussion-hub:register-integration", callback: (provider: LlmHub) => void): EventRef;
  on(name: "discussion-hub:unregister-integration", callback: (request: { integration: LlmHub }) => void): EventRef;
  trigger(name: "discussion-hub:ready", receiver: { registerIntegration(provider: LlmHub): () => void }): void;
}

export class LlmHubConnection {
  private current?: LlmHub;
  private listeners = new Set<() => void>();
  snapshot = () => this.current;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private update(provider?: LlmHub) {
    if (this.current === provider) return;
    this.current = provider;
    for (const notify of this.listeners) notify();
  }

  connect(plugin: Plugin) {
    const workspace = plugin.app.workspace as unknown as HubEvents;
    const remove = (provider: LlmHub) => {
      if (this.current === provider) this.update();
    };
    const registerIntegration = (provider: LlmHub) => {
      if (provider?.id === "llm-hub" && provider.protocolVersion === 1 &&
          typeof provider.listModels === "function" && typeof provider.streamText === "function") {
        this.update(provider);
      }
      return () => remove(provider);
    };
    plugin.registerEvent(workspace.on("discussion-hub:register-integration", registerIntegration));
    plugin.registerEvent(workspace.on("discussion-hub:unregister-integration", request => remove(request?.integration)));
    // Ask providers that loaded before Accounting to register as well.
    workspace.trigger("discussion-hub:ready", { registerIntegration });
  }
}
