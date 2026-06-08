# @vigilith/task-graph-runtime

Provider-neutral contracts for turning planner output into an auditable dry-run
task graph.

## Responsibilities

- Represent planner output as `TaskGraphPlan`, `TaskNode`, and `TaskEdge`
  records with no executor, adapter, shell, filesystem, network, or sensor
  handles.
- Reuse `@vigilith/capability-registry` manifests or lookup results instead of
  inventing a separate provider-specific capability contract.
- Carry planner-aligned task-node policy metadata so
  `PlanPolicyRequirement.requiredOutcome` maps naturally into each node's
  policy boundary.
- Require every node to carry `policyEvaluationRequired: true`,
  provider-neutral capability metadata, `ActionProposal` metadata, sensitivity,
  data boundary, retention, impacts, explicit permission grants, explicit task
  policy metadata, and `executed: false`.
- Run graphs in dry-run mode only. Node and graph results always expose
  `executed: false` and `performedEffects: 0`.
- Reuse `@vigilith/action-router` dry-run routing contracts instead of
  inventing graph-level execution semantics.
- Fail closed for missing policy context, blocked or unknown capability
  lookups, unsupported action kinds, invalid graph dependencies, router
  failures, or blocked policy outcomes.

## Trust Boundary

The runtime accepts only redacted action metadata and explicit policy context.
It does not read raw screen content, messages, audio, video, credentials,
token balances, prompts, files, device state, adapter payloads, or runtime
handles. It does not persist input, transmit data externally, invoke a real
model, or execute an action.

Capability contracts are derived from provider-neutral registry manifests and
remain dry-run only. Unknown, malformed, or mismatched capabilities fail
closed before the router is called.
