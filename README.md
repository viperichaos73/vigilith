# Vigilith

Vigilith is a **zero-prompt ambient AI agent**. Instead of waiting for a chat
prompt, it observes user-approved context, detects situations where help may be
useful, decides whether intervention is justified, and routes actions through a
permission-aware policy layer.

This repository currently contains provider-neutral contracts, deterministic
mocks, Vigilith-native planner drafts, capability manifests, dry-run task
graphs, in-memory runtime audit traces, reusable synthetic e2e state,
generated local synthetic dev UI fixtures, and tests for the safety boundary.
It is not a Hermes/OpenClaw integration, does not yet capture screens, record
audio or video, connect accounts, persist sensitive context, invoke models, or
execute real-world actions.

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
  runtime audit traces, action proposals, dry-run routing, UI state, and
  synthetic integration state.
- A reusable synthetic e2e runner in `packages/integration-contract` that
  returns typed `UiStateModel` or the full synthetic demo result.
- A dependency-free dev preview runner, `pnpm dev:preview`, that binds only to
  `127.0.0.1` and serves the checked-in local interactive dev UI shell.
- Deterministic tests for policy outcomes, confirmation handling, context
  minimization, perception filtering, capability manifest lookup, task-graph
  dry runs, runtime audit trace safety, action routing, adapter manifests, UI
  models, desktop placeholders, and the synthetic end-to-end flow.
- Mock-only `services/` and `adapters/` packages that expose explicit
  contracts without connecting to real sensors, accounts, tools, or external
  services.
- A desktop placeholder model in `apps/desktop` that surfaces safety
  disclosure, visible controls, synthetic ambient state, permissions, audit
  timeline, and dry-run action state.
- Synthetic examples under `examples/`, including a generated static local dev
  UI fixture, a local interactive dev UI shell, and scenario matrix/browser
  TypeScript exports rendered from synthetic e2e runner output.

Not implemented yet:

- Real screen, microphone, camera, message, application, token, or device
  sensing.
- Real account connections, external service calls, model invocation,
  persistence, remote transmission, or credential access.
- Real action execution, including filesystem changes, messages, payments,
  shell commands, system changes, device control, or third-party agent runtime
  execution.
- A production desktop runtime, permission grant lifecycle, or confirmation UI.
- Real capability adapters or runtime integrations for Screenpipe,
  ActivityWatch, MCP, Home Assistant, Node-RED, OpenClaw, Hermes, Open
  Interpreter, or similar systems.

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

Preview the local interactive dev UI shell with the local-only runner:

```sh
pnpm dev:preview
```

The runner binds only to `127.0.0.1` and serves
`examples/local-interactive-dev-ui-shell/index.html`. To avoid starting a local
HTTP server, use:

```sh
pnpm dev:preview -- --file
```

You can also open either checked-in HTML fixture directly:

```sh
xdg-open examples/local-synthetic-dev-ui/index.html
xdg-open examples/local-interactive-dev-ui-shell/index.html
```

The synthetic scenario matrix and scenario browser are TypeScript exports for
tests, local inspection, and future preview tooling. All current preview paths
use synthetic fixtures only. They do not perform real sensing, connect
adapters, call providers, persist sensitive context, transmit data, or execute
actions.

Start with [docs/onboarding.md](docs/onboarding.md) for the new developer
guide, [docs/architecture.md](docs/architecture.md) for the intended data flow,
[docs/permissions-model.md](docs/permissions-model.md) for the safety boundary,
[docs/security-readiness.md](docs/security-readiness.md) for the checklist that
must be complete before real sensing, adapter I/O, action execution, desktop
runtime, or persistent memory,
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
I/O, no persistence or transmission, and zero performed effects. The local
synthetic UI and local interactive dev UI shell are documented in
[docs/dev/interactive-dev-ui.md](docs/dev/interactive-dev-ui.md).

Real sensing and action execution are intentionally absent because Vigilith's
product model is consent-first and policy-controlled. Before any real capture,
external I/O, persistent memory, desktop runtime, or execution path is added,
the project must satisfy the entry conditions in
[docs/security-readiness.md](docs/security-readiness.md).

## Next Roadmap

The intended next sequence is:

1. Add confirmation UI that records explicit, revocable review state without
   treating approval as execution.
2. Add real capability adapters only after grants, visible status, revocation,
   retention, policy gating, security readiness, and failure-path tests are in
   place.
