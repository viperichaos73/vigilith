# @vigilith/integration-contract

Synthetic end-to-end contracts and a reusable demo runner for the current
integration branch.

The package composes only mock and dry-run components:

- planner drafts and plan-policy metadata
- capability manifest lookup
- dry-run task graph assembly
- mock permission grants
- synthetic observations
- mock event candidates
- minimized context snapshots
- policy-engine evaluation
- provider-neutral model request pipeline checks
- dry-run action routing
- framework-neutral `UiStateModel` and audit models

It does not read real sensors, call real desktop APIs, transmit data, persist raw
context, invoke a real model, integrate Hermes/OpenClaw, or execute actions.
The tests assert that every action proposal requires policy evaluation and that
final action results keep `executed: false`.

## Model Request Pipeline Contract

The integration tests include a metadata-only model request pipeline:

```text
minimized context snapshot
 -> policy-engine decision
 -> redaction and permission metadata
 -> ModelRequest
```

This path uses `@vigilith/model-provider`'s pipeline helper to prove the
contract can create a `ModelRequest` without invoking a provider. The fixture
passes only redacted summary counts, active permission grants, and policy
metadata. It asserts zero model invocations, zero provider calls, zero network
calls, zero persistence, and zero action execution.

The same contract also proves that external, retained, highly sensitive, and
cross-boundary model request attempts fail closed as `requires_confirmation`
instead of silently becoming allowed requests.

## Model API Readiness Contract

`runSyntheticModelApiReadiness()` composes the future API-call boundary without
connecting a provider:

```text
minimized redacted context summary
 -> active permission grant
 -> allowed policy decision
 -> ModelRequest pipeline helper
 -> opaque SecretReference and credential boundary evaluation
 -> mock-only adapter manifest evaluation
```

The runner is synthetic metadata only. It never accepts a provider instance,
SDK client, endpoint, environment variable, raw secret, secret store, network
handle, filesystem handle, persistence handle, or executor. The allowed path
proves only that a redacted, local-ephemeral, session-scoped request can reach
mock-only adapter evaluation with an opaque credential reference. It still
returns `readyForRealProviderInvocation: false`.

The contract summary records `modelInvocationPerformed: false`,
`providerInvoked: false`, `externalIo: false`, `networkCalled: false`,
`secretMaterialReturned: false`, `rawSecretIncluded: false`,
`actionExecuted: false`, and `performedEffects: []` across success and
fail-closed cases. The failure matrix covers missing, revoked, expired, future,
retention-mismatched, data-boundary-mismatched, and sensitivity-mismatched
grants; blocked policy; confirmation-required policy without a receipt; raw
prompt fields; raw secret fields; stale policy metadata; policy bypass
attempts; malformed adapter manifests; and unavailable, paused, revoked, or
blocked provider manifests. All fail closed before any provider invocation path
exists.

## Synthetic Agent-Kernel Contract

The package now includes a synthetic integration-level contract that walks
through:

```text
planner draft
 -> capability lookup
 -> task graph dry run
 -> runtime audit trace summary
```

The chain is still metadata-only and dry-run only. It records
`policyEvaluationRequired: true`, `executed: false`, zero performed effects,
and redacted summaries throughout.

`runSyntheticAgentKernel()` exposes that chain as a reusable typed runner.
`runSyntheticAgentKernelSummary()` returns a compact typed summary for examples,
smoke checks, and docs.
`createAgentKernelInspectorModelFromSyntheticResult()` converts the typed
runner result into the agent-kernel inspector presentation contract without
connecting a real model, adapter, runtime, executor, persistence, or network.
`createSyntheticAgentKernelInspectorModel()` runs the same synthetic fixture
and returns that inspector model for local HTML fixture generation.

Inputs:

- `createdAt`, `evaluatedAt`, `plannedAt`, `recordedAt`: optional deterministic
  ISO timestamps for planner, task-graph, and audit events.

Outputs:

- full `SyntheticAgentKernelResult` with the planner draft, plan decision,
  capability lookup, permission grant, task graph plan/result, runtime audit
  trace, runtime audit summary, route result, invocation counters, and safety
  boundary.
- compact `SyntheticAgentKernelSummary` with policy outcome, task-graph dry-run
  status, `executed: false`, `performedEffects: 0`,
  `policyEvaluationRequired: true`, raw-sensitive-content flag, audit counts,
  and zero invocation counts for model, adapter, runtime, and executor paths.

Safety boundary:

- planner output remains `planOnly` with action execution disabled.
- capability lookup remains manifest-only and provider-neutral.
- task graph execution remains `dry_run` only with zero performed effects.
- runtime audit trace storage remains `in_memory_only`.
- model, adapter, runtime, and executor invocation counts remain zero.
- raw sensitive content is not included anywhere in the runner output.

## Synthetic Demo Runner

`runSyntheticE2eDemo()` is the reusable runner for dev UI and examples. By
default it returns `Promise<UiStateModel>`. Passing `{ output: "demo_result" }`
returns the full `SyntheticE2eDemoResult`.

Inputs:

- `actionKind`: one of the built-in synthetic action fixtures, defaulting to
  `create_local_draft`.
- `actionRiskFactors`: optional synthetic risk-factor override for fail-closed
  examples such as `unknown` or `unclassified`.
- `actionGrantExpiresAt` and `actionGrantRevokedAt`: optional synthetic action
  grant state overrides for expired or revoked examples.
- `occurredAt`, `windowStartsAt`, `windowEndsAt`: deterministic ISO timestamps.
- `purpose`: fixture purpose, defaulting to `synthetic-assist`.
- `observationSummary`, `eventSummary`: minimized synthetic summaries.
- `output`: `ui_state` or `demo_result`.

Outputs:

- typed `UiStateModel` for framework-neutral UI rendering.
- full demo result with the synthetic source, grant, event candidate, fixture
  flow, action proposal, action-router dry-run result, UI state, and safety
  boundary.

Safety boundary:

- uses only in-process synthetic fixtures and mock providers.
- does not connect real sensing, desktop APIs, adapters, network, file-system
  persistence, accounts, credentials, token balances, or external services.
- routes every action proposal through `@vigilith/policy-engine` via
  `@vigilith/action-router`.
- keeps action routing dry-run only with `executed: false` and no performed
  effects.
- emits minimized context summaries and metadata only; payload references are
  omitted before context or UI output.

## Synthetic Scenario Matrix

`runSyntheticE2eScenarioMatrix()` returns compact summaries for synthetic demo
scenarios that help developers compare policy outcomes without enabling any new
capability:

- `allowed`: active grant and low-risk local draft preview.
- `requires_confirmation`: privacy-sensitive local persistence that remains
  protected; a receipt can only feed policy reevaluation.
- `blocked`: critical financial action blocked by policy.
- `revoked`: local draft grant marked revoked before evaluation.
- `expired`: local draft grant expired before evaluation.
- `unknown/unclassified`: proposal risk factors that fail closed.

Each `SyntheticE2eScenarioSummary` includes the scenario label, action kind,
risk factors, action grant state, policy outcome, policy reason, dry-run status,
`executed: false`, execution-plan `executed: false`, audit count, performed
effect count, raw-sensitive-content flag, and the safety boundary flags.

Revoked and expired rows are fixture states only. The matrix does not mutate
real permission stores, read files, send network traffic, capture sensors, or
execute actions.

## Synthetic Scenario Browser

`createSyntheticScenarioBrowserModel()` builds a reusable dev-UI browser model
from the scenario matrix. It preserves the stable display order:

- `allowed`
- `requires_confirmation`
- `blocked`
- `revoked`
- `expired`
- `unknown/unclassified`

Each `SyntheticScenarioBrowserScenarioSummary` includes:

- `policyOutcome`
- `dryRunStatus`
- `executed: false`
- `retention`
- `grantState` and the scoped grant summary
- `confirmationReviewSummary`
- `safetyBoundary`

The browser helper is presentation-only. It calls the synthetic matrix runner,
keeps approval controls as intent-only review state, and exposes no real
sensing, network, file-system persistence, credential, account, token-balance,
or action-execution capability.

Use `createSyntheticScenarioBrowserModelFromSummaries()` when a test or dev UI
already has matrix rows and only needs the browser-shaped model.

## Contract Flow

```text
mock permission grant
 -> synthetic observation
 -> event candidate
 -> minimized context snapshot
 -> action proposal
 -> policy evaluation
 -> dry-run action result
 -> typed UI/audit model
```

The package uses the same provider-neutral vocabulary as the rest of the
integration branch:

- risk: `low`, `medium`, `high`, `critical`
- sensitivity: `public`, `personal`, `sensitive`, `highly_sensitive`
- boundary: `local_ephemeral`, `local_persistent`, `external`
- outcome: `blocked`, `requires_confirmation`, `allowed`

`unknown` and `unclassified` are fail-closed action factors or invalid inputs,
not normal risk levels. UI audit labels such as `asked` or `denied` are
presentation mapping only.
