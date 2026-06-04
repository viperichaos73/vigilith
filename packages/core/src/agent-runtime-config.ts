import type { Identifier } from "./primitives.js";

export interface AgentRuntimeConfig {
  readonly agentId: Identifier;
  readonly enabled: boolean;
  readonly decisionIntervalMs: number;
  readonly maxContextAgeMs: number;
  readonly memoryRecallLimit: number;
  readonly actionMode: "propose-only";
}
