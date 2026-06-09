# @vigilith/action-router

Turns safe `ActionProposal` metadata into policy-gated dry-run plans and
results.

## Responsibilities

- Evaluate every route request with an injected `PolicyGate`.
- Accept value-free action metadata only; raw sensitive input is not part of
  the router contract.
- Fail closed for critical risk, unknown risk factors, unclassified risk
  factors, and malformed action classification.
- Require confirmation for high-risk, external-communication, destructive, and
  financial, credential, privacy-sensitive, arbitrary-code, configuration,
  physical-device, and sensitive-sensor actions even if a gate returns
  `allowed`.
- Preserve stricter policy decisions. A policy `blocked` or
  `requires_confirmation` outcome is never downgraded by the router.
- Use router-canonical outcomes internally:
  `blocked`, `requires_confirmation`, and `allowed`.
- Return auditable, user-readable routing results without exposing raw input.

`MockActionRouter` and `ConservativeMockPolicyGate` are deterministic test
doubles. They never execute actions: allowed low- and medium-risk requests are
reported as `dry_run`, high-risk requests require confirmation, and critical
unknown-factor, or unclassified requests are blocked. `executed` is always
`false`.

`PolicyGateAdapter` contains only contract mapping. It maps policy-source
outcomes `deny`, `ask`, and `allow` to the canonical router outcome names
`blocked`, `requires_confirmation`, and `allowed`. `deny`, `ask`, and `allow`
are external source-adapter inputs only; they are not used in router execution
plans or results. The adapter does not copy policy-engine rules or make
authorization decisions. Unknown policy-source outcomes fail closed as
`blocked`.

`PolicyEngineGate` adapts policy-memory's `PolicyEngine` directly. The caller
must pass explicit evaluation context: sensitivity, data boundary, retention,
impacts, and permission grants. Missing or partial context fails closed with
`blocked`; the router does not infer grants, sensitivity, impacts, boundary, or
retention from an
action proposal.

`attachReceiptToEvaluationContext()` is a small immutable helper for attaching
a confirmation receipt to the next policy-engine evaluation context. It does
not validate receipts, call an executor, call an adapter, create a receipt
store, or change router disposition by itself. A receipt that reaches
`PolicyEngineGate` can only be considered by the policy engine during
reevaluation, and protected actions still return `requires_confirmation` or
`blocked` when policy requires it.

## Policy-Memory Mapping

`PolicyGateRequest` includes explicit mapping slots for a future
policy-memory `ActionRequest`: `sensitivity`, `dataBoundary`, `impacts`,
`permissionGrants`, and `confirmationReceipts`. Direct `PolicyEngineGate`
calls also require explicit `retention`. These fields are a draft mapping
scaffold, marked with
`policyMemoryMappingStatus: "draft_mapping_not_default_policy_engine_request"`.
They remain for legacy or external policy-source adapters that are not the
direct `PolicyEngineGate`.

Current mapping limits:

- `sensitivity` is inferred from risk factors and never includes raw input.
- `dataBoundary` is `redacted_summary_only`, with no external transmission or
  persistence.
- `impacts` map high/critical risk and risk factors to disposition floors.
- `permissionGrants` and `confirmationReceipts` are empty placeholders because
  `ActionProposal` does not carry policy-memory grant or receipt records.
  Explicit receipt records may be attached to direct `PolicyEngineGate`
  evaluation context, but they are reevaluation evidence only.

Concrete external executors remain out of scope. Future real execution must
obtain a current policy decision immediately before execution.
