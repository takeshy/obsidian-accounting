import type { EventRef, Plugin } from "obsidian";

// These plugins publish attachment-capable adapters even without Discussion Hub.
const names = {
  "llm-hub": "LLM Hub",
  "local-llm-hub": "Local LLM Hub",
  "gemini-helper": "Gemini Helper",
};
export type ProviderId = keyof typeof names;
const supported = Object.keys(names) as ProviderId[];
export interface Model { id: string; name: string }
export interface Receipt { name: string; mimeType: string; type: "image" | "pdf"; data: string }
export interface AiProvider {
  id: ProviderId;
  name?: string;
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

export const providerName = (provider: AiProvider) => names[provider.id];

// Keep only models that answer through a chat endpoint, never an agent CLI.
// LLM Hub's local models need the desktop app.
export function usableModel(provider: AiProvider, model: Model, mobile: boolean) {
  if (provider.id === "gemini-helper") return true;
  // Local LLM Hub lists the server's own model IDs, including tags such as qwen:4b.
  if (provider.id === "local-llm-hub") return !mobile && !!model.id.trim() && !model.id.startsWith("cli:");
  return model.id.startsWith("api:") || (!mobile && model.id.startsWith("local-llm:"));
}

interface HubEvents {
  on(name: "discussion-hub:register-integration", callback: (provider: AiProvider) => void): EventRef;
  on(name: "discussion-hub:unregister-integration", callback: (request: { integration: AiProvider }) => void): EventRef;
  trigger(name: "discussion-hub:ready", receiver: { registerIntegration(provider: AiProvider): () => void }): void;
}

export class AiProviders {
  private current = new Map<ProviderId, AiProvider>();
  private list: AiProvider[] = [];
  private listeners = new Set<() => void>();
  snapshot = () => this.list;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private changed() {
    this.list = supported.flatMap(id => this.current.get(id) ?? []);
    for (const notify of this.listeners) notify();
  }

  private add(provider: AiProvider) {
    if (this.current.get(provider.id) === provider) return;
    this.current.set(provider.id, provider);
    this.changed();
  }

  private remove(provider?: AiProvider) {
    if (!provider || this.current.get(provider.id) !== provider) return;
    this.current.delete(provider.id);
    this.changed();
  }

  connect(plugin: Plugin) {
    const workspace = plugin.app.workspace as unknown as HubEvents;
    const registerIntegration = (provider: AiProvider) => {
      if (supported.includes(provider?.id) && provider.protocolVersion === 1 &&
          typeof provider.listModels === "function" && typeof provider.streamText === "function") {
        this.add(provider);
      }
      return () => this.remove(provider);
    };
    plugin.registerEvent(workspace.on("discussion-hub:register-integration", registerIntegration));
    plugin.registerEvent(workspace.on("discussion-hub:unregister-integration", request => this.remove(request?.integration)));
    // Ask providers that loaded before Accounting to register as well.
    workspace.trigger("discussion-hub:ready", { registerIntegration });
  }
}
