# @vigilith/event-detector

Identifies meaningful event candidates within normalized, authorized
observations.

## Responsibilities

- Emit traceable candidates with importance, confidence, related observation
  IDs, purpose, and permission grant IDs.
- Return detection explanations for each mock batch, including why a candidate
  was emitted or why no candidate was produced.
- Produce a preliminary `ShouldInterruptDecision` that downstream decision and
  policy components may inspect, with an explanation for why the mock threshold
  was or was not met.
- Provide a deterministic mock detector for tests and local composition.

## Trust Boundary

The detector receives observations from callers. It does not collect context,
read applications, authorize interventions, or execute actions.
`ShouldInterruptDecision` is never permission to notify, communicate, or act;
it may only enter a policy/action pipeline that performs fresh policy
evaluation before anything user-visible or external happens.

`MockEventDetector` only returns caller-supplied candidate batches. Its
interrupt logic compares candidate importance to a configured mock threshold.
The result is an inspectable suggestion, not a policy decision and not consent
to take action.
