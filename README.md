# Vigilith

Vigilith is a **zero-prompt ambient AI agent**. Instead of waiting for a chat
prompt, it observes user-approved context, detects situations where help may be
useful, decides whether intervention is justified, and routes actions through a
permission-aware policy layer.

This repository currently contains provider-neutral contracts, deterministic
mocks, Vigilith-native planner drafts, capability manifests, dry-run task
graphs, in-memory runtime audit traces, runtime readiness gates, readiness
milestone maps, API-ready model provider contracts with disabled/noop/mock
implementations, reusable synthetic e2e state, generated local synthetic dev
UI fixtures, and tests for the safety boundary.
It is not a Hermes/OpenClaw integration, does not yet capture screens, record
audio or video, connect accounts, persist sensitive context, invoke real
models, or execute real-world actions.

## Principles

- **Consent before sensing:** every sensor and integration is explicit,
  inspectable, and revocable.
- **Least privilege:** adapters and actions receive only the capabilities they
  need.
- **Risk-aware autonomy:** low-risk actions may run automatically when policy
  allows; higher-risk actions require confirmation.
- **Local-first boundaries:** raw context should remain on-device unless the
  user explicitly permits another destination.
- **Explainability:** proactive suggestions and actions must be attributable to
  context, policy, and a decision.
- **Replaceable integrations:** external projects and providers live behind
  adapters rather than defining the core architecture.

## Vigilith-Native Agent Kernel

The current planner, capability, task-graph, and runtime-audit work is a
Vigilith-native agent-kernel contract. It is not a Hermes/OpenClaw runtime
integration, does not call a real model, and does not execute an action.

OpenClaw, Hermes, and similar runtimes remain optional future adapter targets
that would live behind explicit provider boundaries. They are not copied into
this repository, are not required by the core contracts, and are not part of
the synthetic agent-kernel flow exercised by the current tests.

All third-party names are used only to describe compatibility. Vigilith's
adapters are unofficial, are not endorsed by upstream projects, and do not use
their logos or brand assets.

## Model API Readiness

The current model work is **API-ready contracts**, not a real API
integration. `@vigilith/model-provider` defines the typed request, response,
redaction, policy, retention, credential-boundary, and audit metadata that a
future adapter must satisfy. The package can validate metadata-only requests
and return deterministic disabled/noop/mock responses for tests.

What works now:

- Constructing and validating redacted metadata-only model requests.
- Proving policy, permission, retention, sensitivity, and redaction metadata
  must exist before a request can be represented.
- Exercising disabled/noop/mock providers that always report
  `modelInvocationPerformed: false`, `externalIo: false`, and
  `networkCalled: false`.
- Evaluating future adapter manifests as metadata only, with fail-closed
  states for unavailable, blocked, paused, revoked, or policy-required
  providers.

What does not work now:

- No OpenAI, Anthropic, Hermes, OpenClaw, hosted-model, local-model, or
  runtime provider is supported or connected. Those names may describe future
  adapter targets only after the required security and license review.
- No API key is read, requested, stored, resolved, or passed to any client.
- `process.env`, local files, OS keychains, secret stores, logs, memory raw
  content, and ambient context are not read for credentials.
- No network request, provider SDK call, HTTP call, embedding call, prompt
  assembly, inference call, streaming call, or model invocation occurs.
- No prompt, full context, model output, provider response payload, credential,
  token, or token balance is persisted.
- No model output can execute or authorize an action.

The disabled adapter boundary is deliberate: it lets the project test the
shape of safe API integration without crossing into live credentials, network
I/O, model invocation, retention, or execution.

Future real provider adapters are locked until all of these are complete and
documented: explicit permission grants, policy evaluation immediately before
invoke, a redaction pipeline, opaque credential references only, confirmation
receipts when policy requires them, minimized audit records, enforced
retention, failure-path tests, and third-party license audit.

## Repository Layout

| Area | Responsibility |
| --- | --- |
| `apps/desktop` | Desktop placeholder shell and synthetic ambient flow models |
| `packages` | Provider-neutral domain logic, policy, dry-run routing, and UI contracts |
| `adapters` | Mock-only boundaries for third-party systems and protocols |
| `services` | Sensor and capability service contracts with fixture-only mocks |
| `docs` | Product, architecture, and permission decisions |
| `examples` | Synthetic examples and fixture-only dev UI for current contracts |

## Current Status

Implemented today:

- Provider-neutral TypeScript package contracts for perception, event
  detection, context assembly, intervention decisions, planner drafts,
  permissions, provider-neutral capability manifests, dry-run task graphs,
  runtime audit traces, runtime readiness gates and milestone maps, model
  provider requests/responses, action proposals, dry-run routing, UI state,
  and synthetic integration state.
- `@vigilith/model-provider` defines API-ready, metadata-only model requests,
  responses, redaction/sensitivity/policy metadata, future adapter manifests,
  and deterministic disabled/noop/mock providers. It rejects raw prompts, full
  context, secrets, tokens, credentials, and unredacted input, and always
  reports `modelInvocationPerformed: false`, `externalIo: false`, and
  `networkCalled: false`.
- A reusable synthetic e2e runner in `packages/integration-contract` that
  returns typed `UiStateModel` or the full synthetic demo result.
- A reusable synthetic agent-kernel runner in
  `packages/integration-contract` that returns the typed planner draft,
  capability lookup, task-graph dry-run result, runtime audit trace, and a
  compact summary with zero invocation counts across model, adapter, runtime,
  and executor paths.
- A provider-neutral confirmation receipt issuer contract that turns an exact
  confirmation request plus explicit approved UI intent into a revocable,
  expiring receipt for later policy reevaluation only.
- A dependency-free dev preview runner, `pnpm dev:preview`, that binds only to
  `127.0.0.1` and serves only the checked-in local HTML fixture route
  allowlist.
- Deterministic tests for policy outcomes, confirmation handling, context
  minimization, perception filtering, capability manifest lookup, task-graph
  dry runs, runtime audit trace safety, action routing, adapter manifests, UI
  models, desktop placeholders, model provider contracts, memory persistence
  boundary evaluation, runtime readiness gates and milestone maps, and the
  synthetic end-to-end flow.
- Mock-only `services/` and `adapters/` packages that expose explicit
  contracts without connecting to real sensors, accounts, tools, or external
  services.
- A desktop placeholder model in `apps/desktop` that surfaces safety
  disclosure, visible controls, synthetic ambient state, permissions, audit
  timeline, and dry-run action state.
- Synthetic examples under `examples/`, including a generated static local dev
  UI fixture, a local interactive dev UI shell, a static agent-kernel
  inspector fixture, a synthetic agent-kernel demo, and scenario
  matrix/browser TypeScript exports rendered from synthetic runner output.
- A static local readiness dashboard that shows the five real-capability gate
  categories plus their roadmap stages from `unavailable` to
  `integration_ready`, including the next missing critical milestone
  conditions.

Not implemented yet:

- Real screen, microphone, camera, message, application, token, or device
  sensing.
- Real account connections, external service calls, real model invocation,
  real model provider adapters, persistence, remote transmission, or
  credential access.
- Real action execution, including filesystem changes, messages, payments,
  shell commands, system changes, device control, or third-party agent runtime
  execution.
- A production desktop runtime, permission grant lifecycle, confirmation UI, or
  durable confirmation receipt store.
- Real capability adapters or runtime integrations for Screenpipe,
  ActivityWatch, MCP, Home Assistant, Node-RED, OpenClaw, Hermes, Open
  Interpreter, or similar systems.
- Any promotion of the readiness milestones into real sensing, model
  invocation, adapter I/O, persistent memory, or action execution. The
  milestone maps are provider-neutral route maps only.

## Getting Started

Requirements: Node.js 20+ and pnpm 10+.

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm examples:typecheck
pnpm examples:check-fixtures
```

`pnpm typecheck` runs the repository TypeScript check and then runs
`pnpm examples:typecheck`. `pnpm test` runs each package or app test script
that exists in the workspace, script tests, and the dev UI fixture drift check.

## Dev Preview Quickstart

The current dev preview surfaces are checked-in local fixtures and TypeScript
exports. They are not a production desktop runtime, connected sensor surface,
adapter I/O path, or action executor.

Preview the checked-in local HTML fixtures with the local-only runner:

```sh
pnpm dev:preview
```

The runner binds only to `127.0.0.1` and serves only this fixed allowlist:

| Route | Checked-in fixture |
| --- | --- |
| `/` or `/interactive` | `examples/local-interactive-dev-ui-shell/index.html` |
| `/agent-kernel` | `examples/local-agent-kernel-inspector/index.html` |
| `/synthetic` | `examples/local-synthetic-dev-ui/index.html` |
| `/readiness` | `examples/local-readiness-dashboard/index.html` |

It does not serve `/index.html`, path traversal attempts, arbitrary repository
files, generated assets outside the allowlist, or any user-provided file path.
To avoid starting a local HTTP server, use:

```sh
pnpm dev:preview -- --file
```

That command prints every openable checked-in fixture path, direct `file:`
URL, route mapping, and the safety boundary.

You can also open any checked-in HTML fixture directly:

```sh
xdg-open examples/local-synthetic-dev-ui/index.html
xdg-open examples/local-interactive-dev-ui-shell/index.html
xdg-open examples/local-agent-kernel-inspector/index.html
xdg-open examples/local-readiness-dashboard/index.html
```

The synthetic scenario matrix and scenario browser are TypeScript exports for
tests, local inspection, and future preview tooling. All current preview paths
use synthetic fixtures only. They do not perform real sensing, connect
adapters, invoke real models, persist sensitive context, transmit data, or
execute actions.

Start with [docs/onboarding.md](docs/onboarding.md) for the new developer
guide, [docs/architecture.md](docs/architecture.md) for the intended data flow,
[docs/permissions-model.md](docs/permissions-model.md) for the safety boundary,
[docs/security-readiness.md](docs/security-readiness.md) for the checklist that
must be complete before real sensing, model invocation, adapter I/O, action
execution, desktop runtime, or persistent encrypted memory,
[docs/dev/interactive-dev-ui.md](docs/dev/interactive-dev-ui.md) for the
development-only UI surfaces that demonstrate consent lifecycle, confirmation
review, scenario matrix, and intent-log expectations, and
[docs/third-party-license-audit.md](docs/third-party-license-audit.md) for
third-party reference boundaries. Read [AGENTS.md](AGENTS.md) before
contributing with an AI coding agent.

## Synthetic E2E Flow

The synthetic end-to-end flow is a contract walkthrough, not a product
capability demo. It links a mock permission grant, synthetic observation, event
candidate, minimized context snapshot, action proposal, policy evaluation,
dry-run action result, and UI/audit model. The agent-kernel integration
contracts extend that same synthetic boundary through planner draft, capability
lookup, task-graph dry run, and runtime audit trace summary. They prove that
the pieces can compose while preserving the current safety boundary:
fixture-only data, no raw sensitive content, no model invocation, no adapter
I/O, no persistence or transmission, and zero performed effects. Model
provider contracts are currently noop/mock-only and accept redacted metadata
summaries rather than prompts or full context.

`examples/synthetic-agent-kernel-demo` exposes the planner-to-audit chain as a
typed example export. Its compact summary keeps `executed: false`,
`performedEffects: 0`, `policyEvaluationRequired: true`,
`rawSensitiveContentIncluded: false`, and zero invocation counts for model,
adapter, runtime, and executor code paths. The local synthetic UI, local
interactive dev UI shell, and local agent-kernel inspector fixture are
documented in [docs/dev/interactive-dev-ui.md](docs/dev/interactive-dev-ui.md)
and [docs/ui/audit-log-ui.md](docs/ui/audit-log-ui.md).

Real sensing and action execution are intentionally absent because Vigilith's
product model is consent-first and policy-controlled. Before any real capture,
real model invocation, external I/O, persistent encrypted memory, desktop
runtime, or execution path is added, the project must satisfy the entry
conditions in
[docs/security-readiness.md](docs/security-readiness.md).

The local readiness dashboard exposes the same boundary as a product-facing
roadmap summary: each capability remains unavailable by default, every
milestone map starts at `unavailable`, and the page shows the next missing
critical conditions before `contract_ready`, `ui_ready`, `policy_ready`,
`audit_ready`, or `integration_ready` can be considered complete.

## Next Roadmap

The intended next sequence is:

1. Add confirmation UI that records explicit, revocable review state without
   treating approval as execution.
2. Add real capability adapters only after grants, visible status, revocation,
   retention, policy gating, security readiness, and failure-path tests are in
   place.
