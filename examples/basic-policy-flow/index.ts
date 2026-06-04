import type {
  CoreRiskLevel,
  PolicyOutcome,
} from "../../packages/ui/src/index.js";

export type ExamplePolicyDecision = PolicyOutcome;

export interface ExampleActionProposal {
  readonly id: string;
  readonly kind: string;
  readonly risk: CoreRiskLevel;
  readonly dryRun: true;
}

export interface BasicPolicyFlowResult {
  readonly proposal: ExampleActionProposal;
  readonly decision: ExamplePolicyDecision;
  readonly execution: "not_executed";
  readonly explanation: string;
}

export function runBasicPolicyFlow(
  proposal: ExampleActionProposal,
  evaluate: (proposal: ExampleActionProposal) => ExamplePolicyDecision,
): BasicPolicyFlowResult {
  const decision = evaluate(proposal);

  return {
    proposal,
    decision,
    execution: "not_executed",
    explanation:
      "This example records a policy decision but never executes the proposal.",
  };
}

export const basicPolicyFlowExample = runBasicPolicyFlow(
  {
    id: "proposal-local-suggestion",
    kind: "show_local_suggestion",
    risk: "low",
    dryRun: true,
  },
  () => "requires_confirmation",
);
