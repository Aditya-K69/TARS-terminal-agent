import { MemorySession } from "@openai/agents";
import type { CliMode } from "./modes.js";

export type AgentSession = {
  memory: MemorySession; // conversation history, shared by every turn
  mode: CliMode;
  costUsd: number;
  contextTokens: number;
};

export function createSession(mode: CliMode): AgentSession {
  return { memory: new MemorySession(), mode, costUsd: 0, contextTokens: 0 };
}
