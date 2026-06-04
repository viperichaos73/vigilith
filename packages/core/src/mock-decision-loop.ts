import type { AgentDecision } from "./agent-decision.js";
import type { ContextSnapshot } from "./context-snapshot.js";
import type { DecisionLoop } from "./decision-loop.js";

export class MockDecisionLoop<
  TContext = unknown,
  TActionInput = unknown,
> implements DecisionLoop<TContext, TActionInput> {
  readonly #decisions: AgentDecision<TActionInput>[];

  constructor(decisions: readonly AgentDecision<TActionInput>[] = []) {
    this.#decisions = [...decisions];
  }

  enqueue(decision: AgentDecision<TActionInput>): void {
    this.#decisions.push(decision);
  }

  async decide(
    snapshot: ContextSnapshot<TContext>,
  ): Promise<AgentDecision<TActionInput>> {
    const decision = this.#decisions.shift();

    if (decision !== undefined) {
      return decision;
    }

    return {
      id: `${snapshot.id}:mock-stay-quiet`,
      decidedAt: snapshot.createdAt,
      mode: "stay-quiet",
      confidence: 1,
      rationale: "No mock decision was queued.",
    };
  }
}
