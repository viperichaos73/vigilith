import type {
  Identifier,
  IsoTimestamp,
  Sensitivity,
} from "./primitives.js";

interface AgentDecisionBase {
  readonly id: Identifier;
  readonly decidedAt: IsoTimestamp;
  readonly confidence: number;
  readonly rationale: string;
}

export interface ProposedAction<TInput = unknown> {
  readonly id: Identifier;
  readonly type: string;
  readonly input: TInput;
  readonly sensitivity: Sensitivity;
  readonly permissionGrantIds: readonly Identifier[];
  readonly requiresPolicyEvaluation: true;
}

export type AgentDecision<TActionInput = unknown> =
  | (AgentDecisionBase & {
      readonly mode: "stay-quiet";
    })
  | (AgentDecisionBase & {
      readonly mode: "suggest";
      readonly suggestion: string;
    })
  | (AgentDecisionBase & {
      readonly mode: "propose-action";
      readonly proposedAction: ProposedAction<TActionInput>;
    });
