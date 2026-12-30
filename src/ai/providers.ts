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
export interface DecisionRequest {
  modelId: string;
  input: string;
  questions: Record<string, { type: "choice"; instructions: string; criteria: Record<string, string> }>;
  abortSignal: AbortSignal;
}
export interface DecisionModel extends Model {
  provider: ProviderId;
  requestDecisions(request: DecisionRequest): Promise<unknown>;
}
export interface Receipt { name: string; mimeType: string; type: "image" | "pdf"; data: string }
export interface AiProvider {
  id: ProviderId;
  name?: string;
  protocolVersion: 1;
  listModels(): Promise<Model[]>;
  listDecisionModels?(): Promise<Model[]>;
  requestDecisions?(request: DecisionRequest): Promise<unknown>;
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
  private decisions: DecisionModel[] = [];
  private refresh = new Map<ProviderId, symbol>();
  private listeners = new Set<() => void>();
  snapshot = () => this.list;
  decisionSnapshot = () => this.decisions;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private changed() {
    this.list = supported.flatMap(id => this.current.get(id) ?? []);
    for (const notify of this.listeners) notify();
  }

  private setDecisions(id: ProviderId, models: DecisionModel[]) {
    const previous = this.decisions.filter(m => m.provider === id);
    if (previous.length === models.length && previous.every((m, i) => m.id === models[i].id && m.name === models[i].name)) return;
    this.decisions = [...this.decisions.filter(m => m.provider !== id), ...models]
      .sort((a, b) => supported.indexOf(a.provider) - supported.indexOf(b.provider));
    for (const notify of this.listeners) notify();
  }

  private async loadDecisions(provider: AiProvider) {
    const id = provider.id;
    const revision = Symbol();
    this.refresh.set(id, revision);
    const models: DecisionModel[] = [];
    try {
      const seen = new Set<string>();
      for (const model of await provider.listDecisionModels!()) {
        if (typeof model?.id !== "string" || !model.id.trim() || typeof model.name !== "string" ||
            !model.name.trim() || seen.has(model.id)) continue;
        seen.add(model.id);
        models.push({
          provider: id, id: model.id, name: model.name + " (" + providerName(provider) + ")",
          requestDecisions: request => {
            if (this.current.get(id) !== provider || !this.decisions.some(m => m.provider === id && m.id === request.modelId)) {
              return Promise.reject(new Error("Decision model unavailable"));
            }
            return provider.requestDecisions!(request);
          },
        });
      }
    } catch { models.length = 0; }
    if (this.refresh.get(id) === revision) this.setDecisions(id, models);
  }

  private add(provider: AiProvider) {
    if (this.current.get(provider.id) !== provider) {
      this.current.set(provider.id, provider);
      this.refresh.delete(provider.id);
      this.setDecisions(provider.id, []);
      this.changed();
    }
    if (typeof provider.listDecisionModels === "function" && typeof provider.requestDecisions === "function") {
      void this.loadDecisions(provider);
    }
  }

  private remove(provider?: AiProvider) {
    if (!provider || this.current.get(provider.id) !== provider) return;
    this.current.delete(provider.id);
    this.refresh.delete(provider.id);
    this.setDecisions(provider.id, []);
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
