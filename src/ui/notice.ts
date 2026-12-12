import { Notice } from "obsidian";

export function notifyError(error: unknown): void {
  new Notice(error instanceof Error ? error.message : String(error));
}
