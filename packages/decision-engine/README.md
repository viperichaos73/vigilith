# @vigilith/decision-engine

Defines provider-neutral Vigilith-native decision and planner contracts for
whether Vigilith should remain quiet, suggest help, or propose a plan for
policy review.

## Responsibilities

- Describe a `PlanIntent`, `PlanStep`, `PlanDraft`, `PlanRiskSummary`,
  `PlanPolicyRequirement`, and `PlanDecision`.
- Produce inspectable purpose, scope, explanation, required capabilities,
  risk, sensitivity, data boundary, retention, impact, and permission metadata.
- Require every plan step to declare `purpose`, `scope`, `sensitivity`,
  `dataBoundary`, `retention`, `impacts`, and
  `policyEvaluationRequired: true`.
- Reuse the shared permission vocabulary for `RiskLevel`, `DataSensitivity`,
  `DataBoundary`, `PermissionRetention`, `ActionImpact`, and
  `PolicyOutcome`.
- Fail closed for malformed, unknown, or unclassified plan output.

## Boundary

The planner contract is plan-only. It is a Vigilith-native agent-kernel
contract, not a Hermes or OpenClaw integration. It cannot invoke a real model,
execute actions, call adapters, transmit data remotely, or persist sensitive
context. Its `PlanBoundary` records those constraints as explicit false
capabilities:

- `modelInvocationAllowed: false`
- `adapterInvocationAllowed: false`
- `actionExecutionAllowed: false`
- `remoteTransmissionAllowed: false`
- `sensitivePersistenceAllowed: false`

A `PlanDecision` is not authorization. Even an `allowed` plan only means the
draft is well-formed enough to route to the policy engine before any action
routing. The caller must evaluate the relevant `PlanPolicyRequirement` records
through `@vigilith/policy-engine` immediately before execution.

## Fail-Closed Rules

`unknown` and `unclassified` are never normal risk levels or policy outcomes.
They represent missing or untrusted classification and resolve to a blocked
`PlanDecision` with `reason: "unknown_or_unclassified_plan"`.

Malformed plans, missing required step metadata, invalid timestamps, invalid
shared vocabulary values, and missing policy evaluation flags also resolve to
blocked decisions. The safety floor is conservative:

- `critical` plans are blocked by default.
- High-risk plans require confirmation.
- External, destructive, financial, credential, and privacy-sensitive plans
  cannot auto-execute.
- Local persistent or retained-state plans require confirmation.

## Non-Goals

This package does not:

- capture screen, message, audio, video, device, token, or credential data;
- call AI models or third-party providers;
- call adapters or services;
- route, dry-run, or execute actions;
- store memory or persist sensitive data;
- bypass permission or policy evaluation.

Real sensing, real model invocation, adapter I/O, runtime execution, and
persistence remain outside this package and must satisfy
`docs/permissions-model.md` and the repository security readiness boundary
before implementation.
