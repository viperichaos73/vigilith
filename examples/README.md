# Examples

Small, auditable examples for understanding Vigilith contracts without enabling
real sensors or actions:

- `basic-policy-flow`: routes a synthetic proposal through a supplied policy
  evaluator and records the decision without execution.
- `mock-context-flow`: minimizes explicit synthetic fixtures into local-only
  mock context.
- `dry-run-action-flow`: produces an audit-friendly preview that can never
  execute.
- `synthetic-agent-kernel-demo`: runs the reusable integration-contract
  synthetic agent-kernel chain and exposes either the full typed result or a
  compact typed summary for planner, capability lookup, task-graph dry run,
  runtime audit, and invocation safety checks.
- `synthetic-e2e-demo`: runs the reusable integration-contract demo runner and
  exposes either typed `UiStateModel` or the full synthetic demo result.
- `synthetic-scenario-matrix`: runs the same synthetic runner across compact
  policy outcome examples: allowed, requires confirmation, blocked, revoked,
  expired, and unknown/unclassified.
- `synthetic-scenario-browser`: wraps the synthetic matrix in a dev-UI browser
  model with stable ordering, grouped scenario rows, grant state, confirmation
  review summaries, retention, dry-run status, and safety boundary flags.
- `ambient-desktop-demo`: composes a complete synthetic desktop experience:
  explicit consent, minimized context, suggestion, policy decision, dry-run
  action, and audit timeline.
- `local-synthetic-dev-ui`: renders the integration-contract synthetic runner's
  `UiStateModel` as a generated static local HTML fixture for development
  review.
- `local-interactive-dev-ui-shell`: renders the same `UiStateModel` as a
  zero-dependency static HTML app shell whose controls only update in-page demo
  state or append local intent records.
- `local-agent-kernel-inspector`: renders a framework-neutral inspector model
  for synthetic planner draft, capability lookup, task graph nodes,
  policy/dry-run result, and runtime audit trace summary.
- `local-readiness-dashboard`: renders the provider-neutral runtime readiness
  gates as a static local dashboard showing missing requirements, visible
  controls, policy, audit, retention, and fail-closed stop states.

Examples use synthetic data only. They do not connect adapters, call services,
invoke real models, persist sensitive content, transmit data, or execute
actions.

## Dev Preview Quickstart

Preview the checked-in local HTML fixtures from the repository root:

```sh
pnpm dev:preview
```

The runner is dependency-free, binds only to `127.0.0.1`, and serves only the
fixed checked-in fixture route allowlist:

| Route | Checked-in fixture |
| --- | --- |
| `/` or `/interactive` | `examples/local-interactive-dev-ui-shell/index.html` |
| `/agent-kernel` | `examples/local-agent-kernel-inspector/index.html` |
| `/synthetic` | `examples/local-synthetic-dev-ui/index.html` |
| `/readiness` | `examples/local-readiness-dashboard/index.html` |

It rejects `/index.html`, path traversal, arbitrary files, generated assets
outside the allowlist, and user-provided file paths. Use
`pnpm dev:preview -- --file` to print every direct file path, direct `file:`
URL, route mapping, and safety boundary instead of starting a local HTTP
server.

Open any checked-in HTML fixture directly when you do not need the runner:

```sh
xdg-open examples/local-synthetic-dev-ui/index.html
xdg-open examples/local-interactive-dev-ui-shell/index.html
xdg-open examples/local-agent-kernel-inspector/index.html
xdg-open examples/local-readiness-dashboard/index.html
```

The synthetic scenario matrix and scenario browser are TypeScript exports:

- `examples/synthetic-scenario-matrix/index.ts` exports
  `syntheticScenarioDefinitions`, `syntheticScenarioMatrixSummary`, and
  `syntheticScenarioPolicyOutcomes`.
- `examples/synthetic-scenario-browser/index.ts` exports
  `syntheticScenarioBrowserModel`, `syntheticScenarioBrowserScenarioOrder`,
  `syntheticScenarioBrowserRows`, and `syntheticScenarioBrowserCards`.

These exports are importable models for tests, documentation, local
inspection, and future preview tooling. All preview paths remain synthetic and
local-only.

The ambient demo summary includes safety flags for real sensing, real action
execution, raw sensitive content, and performed effects so developers can verify
that the example teaches product state without adding product capability.

The scenario matrix exposes a compact summary per row with policy outcome,
dry-run status, `executed: false`, audit count, and safety boundary flags.
Revoked and expired rows simulate permission grant state only; they do not
change real permissions or connect any capture/action capability.

The synthetic agent-kernel demo exposes the planner-to-capability-to-task-graph
chain as typed exports. Its summary keeps `executed: false`,
`performedEffects: 0`, `policyEvaluationRequired: true`,
`rawSensitiveContentIncluded: false`, and zero model, adapter, runtime, and
executor invocation counts.

The scenario browser is a reusable presentation model over the matrix for dev
UI review. It lists allowed, requires-confirmation, blocked, revoked, expired,
and unknown/unclassified rows without adding sensing, storage, network, or
action execution.

The local synthetic dev UI is also fixture-only. Its visible review controls
are disabled, and approval does not execute. The preview runner serves it at
`/synthetic`.

The local interactive dev UI shell is fixture-only too. It includes a small
in-page script for local interaction, but it does not use network, storage,
sensing, provider-adapter, desktop-adapter, or action-execution APIs.
Approval does not execute. The preview runner serves it at `/` and
`/interactive`.

The local agent kernel inspector is fixture-only and static. It shows the
planner-to-capability-to-task-graph-to-policy-to-audit chain with
synthetic/dry-run data only, no sensing, no adapter, no model, no execution,
and disabled intent-only controls. The preview runner serves it at
`/agent-kernel`. It is not a runner and cannot turn UI approval into execution.
The fixture is generated from the reusable synthetic agent-kernel runner's
typed result through an integration-contract helper, then rendered by
`@vigilith/ui`.

The local readiness dashboard is fixture-only and static. It renders
`createRuntimeReadinessGates()` from `@vigilith/core` as a provider-neutral
readiness view with all five real-capability gates unavailable by default and
unable to accept future work. Pause, revoke, and blocked summaries fail closed
for every gate. The fixture does not connect sensing, models, adapters,
persistent memory, or action execution.

Validate all example TypeScript with:

```sh
pnpm examples:typecheck
```

The checked-in local HTML files are generated fixtures. Check them
against the current renderer output with:

```sh
pnpm examples:check-fixtures
```

Regenerate them after intentional renderer or synthetic fixture changes with:

```sh
pnpm examples:write-fixtures
```

The fixture script is local-only. It renders synthetic mock state and must not
access the network, call adapters, invoke models, persist sensitive content, or
execute actions. `pnpm test` runs the fixture drift check so CI can catch
checked-in HTML drift.
