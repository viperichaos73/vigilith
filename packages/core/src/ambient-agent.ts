import type { AgentDecision } from "./agent-decision.js";
import type { AgentRuntimeConfig } from "./agent-runtime-config.js";
import type { ContextSnapshot } from "./context-snapshot.js";
import type { Disposable, Identifier } from "./primitives.js";

export type AmbientAgentState = "stopped" | "running" | "paused";

export interface AmbientAgent<
  TContext = unknown,
  TActionInput = unknown,
> extends Disposable {
  readonly id: Identifier;
  readonly config: AgentRuntimeConfig;
  readonly state: AmbientAgentState;

  start(): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  runOnce(
    snapshot: ContextSnapshot<TContext>,
  ): Promise<AgentDecision<TActionInput>>;
}
