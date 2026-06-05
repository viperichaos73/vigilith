# New Developer Onboarding

Vigilith is a zero-prompt ambient AI agent project. The product direction is
proactive, but the current repository is deliberately conservative: it defines
contracts, mock implementations, synthetic flows, policy checks, and UI state
models without enabling real sensing or real action execution.

Use this guide to understand what exists today, what is intentionally missing,
and how to validate local changes.

## What Is Implemented

The current codebase is a TypeScript monorepo with provider-neutral packages,
mock-only adapters and services, synthetic examples, and tests.

Implemented package areas:

- `packages/shared`: common result, event, error, JSON, and brand helpers.
- `packages/core`: provider-neutral ambient agent primitives, context
  snapshots, decisions, event bus, memory-store contracts, and mock decision
  loop wiring.
- `packages/perception`: caller-fed synthetic observation normalization and
  filtering by purpose, grant, expiry, sensitivity, count, and payload rules.
- `packages/event-detector`: event candidate detection and interruption
  suggestions from bounded synthetic inputs.
- `packages/context-engine`: minimized context snapshots with included and
  omitted item explanations.
- `packages/decision-engine`: intervention suggestion contracts.
- `packages/permissions`: provider-neutral action risk, impact, sensitivity,
  data-boundary, policy outcome, and default confirmation vocabulary.
- `packages/policy-engine`: policy evaluation for active grants, canonical
  outcomes, confirmation requests, confirmation receipts, and fail-closed
  cases.
- `packages/memory`: scoped, retention-aware in-memory memory records.
- `packages/actions`: action proposal contracts, mock-only adapter manifests,
  and dry-run result shapes.
- `packages/action-router`: policy-gated dry-run action routing that preserves
  `executed: false`.
- `packages/ui`: framework-neutral ambient status, consent, confirmation,
  audit, context, policy, dry-run view models, a UI-intent-to-runtime boundary,
  and inert/static local HTML rendering for synthetic development state.
- `packages/integration-contract`: reusable synthetic end-to-end UI assembly
  across package boundaries.

Implemented app, service, adapter, and example areas:

- `apps/desktop` exposes a placeholder shell, safety disclosure, security
  notes, explicit runtime boundary states, and a synthetic ambient desktop
  flow. It does not launch Electron, Tauri, operating-system APIs, sensors,
  persistence, network, or executors.
- `services/*` packages define contracts for future screen, speech, vision,
  chat, and token-monitor capabilities. Current implementations are
  fixture-only or interface-only.
- `adapters/*` packages define compatibility boundaries and mock-only
  manifests for future third-party integrations. They do not connect to
  external systems.
- `examples/*` demonstrates the current contracts with synthetic data,
  including synthetic e2e runner outputs, a generated local static HTML UI
  fixture, a local interactive dev UI shell, and scenario matrix/browser
  TypeScript exports. See
  [dev/interactive-dev-ui.md](dev/interactive-dev-ui.md) for the safety
  boundary and local opening instructions.

## What Is Not Implemented

Vigilith does not currently perform real ambient product behavior.

Not implemented today:

- Real screen capture, microphone recording, camera access, message reading,
  application observation, token-balance reading, device-state reading, or
  account connection.
- Real model calls, planner calls, remote transmission, persistence of
  sensitive context, credential access, or token access.
- Real actions such as sending messages, changing files, shell execution,
  system-setting changes, purchases, payments, physical-device control, or
  third-party agent execution.
- A production desktop runtime, tray app, renderer, or operating-system
  permission integration.
- A full permission grant lifecycle, durable policy store, confirmation
  receipt store, or retention cleanup service.
- Real capability adapters for Screenpipe, ActivityWatch, Home Assistant, MCP,
  Node-RED, OpenClaw, Hermes, Open Interpreter, or similar systems.

When a mock says an action "would" happen, read it literally: it is a dry-run
preview with no performed effects.

## How To Run Locally

Requirements:

- Node.js 20 or newer.
- pnpm 10.12.1 or a compatible pnpm 10 release.

Install dependencies:

```sh
pnpm install
```

Run the full repository TypeScript check:

```sh
pnpm typecheck
```

`pnpm typecheck` runs `tsc --project tsconfig.base.json --noEmit` and then
`pnpm examples:typecheck`.

Run tests:

```sh
pnpm test
```

`pnpm test` runs workspace package/app tests, script tests, and the dev UI
fixture drift check.

Check examples directly:

```sh
pnpm examples:typecheck
```

Use this when changing examples or when you want to verify the examples
project without running the whole root typecheck script.

Check or regenerate the checked-in local dev UI HTML fixtures:

```sh
pnpm examples:check-fixtures
pnpm examples:write-fixtures
```

## Dev Preview Quickstart

The current dev preview is intentionally simple: two checked-in HTML fixtures
can be opened directly, while the scenario matrix and scenario browser are
TypeScript exports for tests, local inspection, and future tooling.

Preview the local interactive dev UI shell with the local-only runner:

```sh
pnpm dev:preview
```

The runner binds only to `127.0.0.1` and serves
`examples/local-interactive-dev-ui-shell/index.html`. To avoid starting a local
HTTP server, print a direct-open path instead:

```sh
pnpm dev:preview -- --file
```

Open the checked-in HTML fixtures directly when you do not need the runner:

```sh
xdg-open examples/local-synthetic-dev-ui/index.html
xdg-open examples/local-interactive-dev-ui-shell/index.html
```

The synthetic scenario matrix and scenario browser are TypeScript exports:

- `examples/synthetic-scenario-matrix/index.ts`: exports
  `syntheticScenarioDefinitions`, `syntheticScenarioMatrixSummary`, and
  `syntheticScenarioPolicyOutcomes`.
- `examples/synthetic-scenario-browser/index.ts`: exports
  `syntheticScenarioBrowserModel`, `syntheticScenarioBrowserScenarioOrder`,
  `syntheticScenarioBrowserRows`, and `syntheticScenarioBrowserCards`.

All preview surfaces remain synthetic and local-only. They do not read real
screen, audio, camera, message, token, device, or account state; they do not
perform real adapter I/O; and they do not execute actions.

## Synthetic E2E Flow

The synthetic end-to-end flow is the current proof that the contracts compose
without adding real product capability.

The flow is:

```text
mock permission grant
 -> synthetic observation
 -> event candidate
 -> minimized context snapshot
 -> action proposal
 -> policy evaluation
 -> dry-run action result
 -> UI and audit model
```

There are six closely related synthetic walkthroughs:

- `packages/integration-contract` verifies cross-package assembly into a UI
  state model and exposes the reusable runner.
- `examples/synthetic-scenario-matrix` exposes TypeScript summaries for
  allowed, requires-confirmation, blocked, revoked, expired, and
  unknown/unclassified outcomes.
- `examples/synthetic-scenario-browser` exposes ordered browser-ready scenario
  rows and cards as TypeScript exports over the scenario matrix.
- `examples/local-synthetic-dev-ui` renders that runner output to a generated
  static HTML fixture with no scripts or runtime capability.
- `examples/local-interactive-dev-ui-shell` renders the same state as a local
  static shell whose inline script only updates in-page demo state and local
  intent records.
- `apps/desktop` verifies the desktop placeholder state, disclosure, consent
  panel, audit timeline, policy decision, and dry-run action model.

The development UI boundary is documented in
[dev/interactive-dev-ui.md](dev/interactive-dev-ui.md). It covers the static
fixture, local interactive shell, scenario browser, and intent-only safety
expectations.

The synthetic flow uses fixture data only. It does not read a real screen,
microphone, camera, message, token balance, device state, account, desktop
runtime, or external service. It omits raw sensitive content, reports
`realSensingAvailable: false`, reports `realActionExecutionAvailable: false`,
keeps data local and ephemeral, and records zero performed effects.

The event detector may say an interruption is useful, but that is only a
suggestion. It cannot authorize action. Every action proposal must still pass
through the policy engine or a fail-closed policy gate before the dry-run
router records a result.

## Why There Is No Real Sensing Or Action Yet

This is an intentional product and security boundary, not an unfinished
shortcut.

Vigilith's model is zero-prompt and ambient, so the cost of accidental
authority is high. Screen content, messages, audio, video, device state,
credentials, token balances, and full prompts are sensitive. Adding capture or
execution before the permission and confirmation surfaces are ready would make
it easy to build hidden monitoring, stale authorization, or policy bypasses.

Before real sensing or action execution can be added, the project needs:

- Visible active status for any sensor, integration, or executor.
- First-class deny, pause, review, and revoke controls.
- Purpose-scoped permission grants with expiry, sensitivity ceilings, data
  destinations, and retention rules.
- Mandatory policy evaluation immediately before every proposed action.
- Confirmation UI and fresh confirmation receipts for protected actions.
- Failure-path tests for denial, revocation, expiry, stale confirmations,
  missing grants, and policy blocks.
- Documentation for new data flows, retention behavior, permissions, and
  third-party license boundaries.

The detailed entry conditions for real sensing, real desktop runtime, real
external adapter I/O, real action execution, and persistent encrypted memory
live in [security-readiness.md](security-readiness.md).

## Next Roadmap

The planned order is:

1. Confirmation UI: add explicit review flows and confirmation receipt models
   without converting approval directly into execution.
2. Real capability adapters: connect selected sensors, services, or action
   executors only after permission lifecycle, visible status, revocation,
   retention, policy gating, and tests are complete.

The order matters. Real adapters should plug into already visible and tested
consent, confirmation, audit, and policy paths rather than inventing authority
inside provider-specific code.

## Where To Read Next

- [architecture.md](architecture.md): intended package flow and current
  boundaries.
- [permissions-model.md](permissions-model.md): grants, policy outcomes,
  confirmation, dry-run actions, and revocation expectations.
- [security-readiness.md](security-readiness.md): entry conditions before
  replacing synthetic, mock-only, or dry-run boundaries with real capability.
- [perception-model.md](perception-model.md): observation boundaries and
  future real collection requirements.
- [context-model.md](context-model.md): minimized context snapshots and
  omission explanations.
- [dev/local-development.md](dev/local-development.md): local commands and
  safety defaults while developing.
- [dev/interactive-dev-ui.md](dev/interactive-dev-ui.md): development-only UI
  purpose, local static and interactive fixtures, scenario browser, intent log,
  and non-execution boundary.
- [integrations/README.md](integrations/README.md): adapter boundaries and
  requirements before real integration.
- [third-party-license-audit.md](third-party-license-audit.md): reviewed
  third-party references and license boundaries.
