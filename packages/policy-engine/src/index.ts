export type PolicyOutcome = "deny" | "ask" | "allow";
export type ActionRisk = "low" | "medium" | "high" | "unknown";

export interface ActionRequest {
  id: string;
  type: string;
  requestedAt: string;
  risk: ActionRisk;
  input: unknown;
  permissionGrantIds: string[];
}

export interface PolicyDecision {
  outcome: PolicyOutcome;
  reason: string;
  constraints: string[];
  evaluatedAt: string;
}

export interface PolicyEngine {
  evaluate(request: ActionRequest): Promise<PolicyDecision>;
}
