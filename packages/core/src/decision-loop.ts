import type { AgentDecision } from "./agent-decision.js";
import type { ContextSnapshot } from "./context-snapshot.js";

export interface DecisionLoop<TContext = unknown, TActionInput = unknown> {
  decide(
    snapshot: ContextSnapshot<TContext>,
  ): Promise<AgentDecision<TActionInput>>;
}
