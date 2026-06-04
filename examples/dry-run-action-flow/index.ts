export interface DryRunActionCandidate {
  readonly id: string;
  readonly kind: string;
  readonly summary: string;
}

export interface DryRunActionReport {
  readonly candidateId: string;
  readonly mode: "dry_run";
  readonly wouldExecute: false;
  readonly policyRequiredBeforeFutureExecution: true;
  readonly auditSummary: string;
}

export function previewDryRunAction(
  candidate: DryRunActionCandidate,
): DryRunActionReport {
  return {
    candidateId: candidate.id,
    mode: "dry_run",
    wouldExecute: false,
    policyRequiredBeforeFutureExecution: true,
    auditSummary: `Dry-run preview only: ${candidate.summary}`,
  };
}

export const dryRunActionFlowExample = previewDryRunAction({
  id: "candidate-local-preview",
  kind: "show_local_preview",
  summary: "Would show synthetic content in a future local UI.",
});
