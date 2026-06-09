# Interactive Dev UI

The interactive dev UI is a development-only surface for inspecting Vigilith's
consent-first interaction contracts. It makes local synthetic product states
visible while the repository still uses fixture-only data and dry-run action
results.

It demonstrates:

- Consent lifecycle states as visible product state, not hidden authority.
- Confirmation review controls as intent-only UI events.
- Scenario matrix rows for allowed, requires-confirmation, blocked, revoked,
  expired, and unknown/unclassified outcomes.
- Local intent logs for UI responses without execution authority.

## Quickstart

The current dev preview surfaces are local fixtures and TypeScript exports,
with a dependency-free runner for a fixed checked-in HTML fixture allowlist.

Preview the interactive shell from the repository root:

```sh
pnpm dev:preview
```

The runner binds only to `127.0.0.1` and serves only these routes:

| Route | Checked-in fixture |
| --- | --- |
| `/` or `/interactive` | `examples/local-interactive-dev-ui-shell/index.html` |
| `/agent-kernel` | `examples/local-agent-kernel-inspector/index.html` |
| `/synthetic` | `examples/local-synthetic-dev-ui/index.html` |
| `/readiness` | `examples/local-readiness-dashboard/index.html` |

It does not serve `/index.html`, path traversal attempts, arbitrary repository
files, generated assets outside the allowlist, or user-provided file paths. It
does not read real sensors, call adapters, execute actions, persist data, or
contact external network services. Use `pnpm dev:preview -- --file` to print
all openable checked-in fixture paths, route mappings, direct `file:` URLs, and
the safety boundary instead of starting a local HTTP server.

The checked-in HTML fixtures can also be opened directly:

```sh
xdg-open examples/local-synthetic-dev-ui/index.html
xdg-open examples/local-interactive-dev-ui-shell/index.html
xdg-open examples/local-agent-kernel-inspector/index.html
xdg-open examples/local-readiness-dashboard/index.html
```

The synthetic scenario matrix and scenario browser are TypeScript exports, not
standalone HTML pages:

- `examples/synthetic-scenario-matrix/index.ts` exports
  `syntheticScenarioDefinitions`, `syntheticScenarioMatrixSummary`, and
  `syntheticScenarioPolicyOutcomes`.
- `examples/synthetic-scenario-browser/index.ts` exports
  `syntheticScenarioBrowserModel`, `syntheticScenarioBrowserScenarioOrder`,
  `syntheticScenarioBrowserRows`, and `syntheticScenarioBrowserCards`.

## Safety Boundary

The dev UI is not the production desktop app.

It must not provide:

- Real screen, microphone, camera, message, application, device-state,
  credential, token-balance, or account sensing.
- Real adapter I/O, provider calls, model calls, external service calls,
  account connections, or credential access.
- Real action execution, including filesystem changes, shell commands, sent
  messages, purchases, payments, device control, system changes, or
  third-party agent runtime execution.
- Hidden monitoring, background capture, permission bypasses, or implicit
  retention of sensitive context.

All displayed data comes from synthetic fixtures or explicit local mock state.
All user responses remain local UI intents until an owning runtime validates
current grants, routes a proposed action through the policy engine, and
performs any required confirmation checks. In this repository, action results
remain dry-run-only with `executed: false` and zero performed effects.

Approving a confirmation in a dev UI must keep
`approvalDoesNotExecute: true`, `wouldExecuteAction: false`, and
`performedEffects: []`. It must not create a real confirmation receipt, call an
adapter, or execute an action.

## Static Synthetic UI

`examples/local-synthetic-dev-ui` is a checked-in static fixture:

- Page to open: `examples/local-synthetic-dev-ui/index.html`
- Renderer: `@vigilith/ui`'s `renderSyntheticDevUiHtml`
- State source: `@vigilith/integration-contract` synthetic e2e runner output

Open it directly from the repository root:

```sh
xdg-open examples/local-synthetic-dev-ui/index.html
```

Or use the local-only preview runner at `/synthetic`:

```sh
pnpm dev:preview
```

No dev server is required. The checked-in HTML contains no scripts and has no
runtime capability.

## Local Interactive Shell

`examples/local-interactive-dev-ui-shell` is also a checked-in local fixture:

- Page to open: `examples/local-interactive-dev-ui-shell/index.html`
- Renderer: `@vigilith/ui`'s `renderInteractiveDevUiShellHtml`
- State source: `@vigilith/integration-contract` synthetic e2e runner output

Open it directly from the repository root:

```sh
xdg-open examples/local-interactive-dev-ui-shell/index.html
```

Or use the local-only preview runner:

```sh
pnpm dev:preview
```

The interactive shell is served at `/` and `/interactive`.

The page includes a small inline script only for in-page state changes and the
local intent log. The script must not use network, storage, clipboard,
cookies, sensor, desktop, filesystem, adapter, or action-execution APIs.

Clicking approve, deny, revoke, pause, resume, review permissions, review
audit, or select scenario may update local demo state or record a local
intent. It must not execute actions, create real confirmation receipts, change
real permissions, persist sensitive content, transmit data, or call adapters.

## Local Agent-Kernel Inspector

`examples/local-agent-kernel-inspector` is a checked-in static fixture:

- Page to open: `examples/local-agent-kernel-inspector/index.html`
- Preview route: `/agent-kernel`
- State source: synthetic agent-kernel summary data

Open it directly from the repository root:

```sh
xdg-open examples/local-agent-kernel-inspector/index.html
```

Or use the local-only preview runner and open `/agent-kernel`. The inspector
shows synthetic planner, capability, task graph, policy/dry-run, and runtime
audit state only. Disabled controls remain intent-only examples and cannot
grant permission, call a model, connect an adapter, persist state, or execute
an action.

## Scenario Browser

`examples/synthetic-scenario-browser` exports a browser-ready model over the
synthetic scenario matrix. It keeps a stable order for allowed,
requires-confirmation, blocked, revoked, expired, and unknown/unclassified
rows, with grant state, confirmation review summary, retention, dry-run
status, and safety boundary flags.

The scenario browser is a presentation model only. Revoked and expired rows
simulate grant state; they must not change real permissions or connect
capture/action capabilities.

## Scenario Matrix

`examples/synthetic-scenario-matrix/index.ts` exports TypeScript summaries over
the same synthetic runner. It covers allowed, requires-confirmation, blocked,
revoked, expired, and unknown/unclassified outcomes with dry-run status,
`executed: false`, audit count, receipt-preview safety flags, and explicit
safety boundary flags.

The matrix is not a command, server, live browser, adapter, or executor. It is
an importable model for tests, documentation, local inspection, and future dev
preview tooling.

## Intent Log

`@vigilith/ui` exposes `UiIntentLogModel` and helpers for recording local UI
intents. Intent log items are audit-friendly presentation data with redacted
summaries, related ids, and explicit non-execution flags.

Approval log entries are especially constrained: they record the user's review
intent but do not create confirmation receipts, execute actions, persist
authority, or call adapters.

## Validation

Validate these contracts with:

```sh
pnpm typecheck
pnpm test
pnpm examples:typecheck
pnpm examples:check-fixtures
```

The checked-in HTML fixtures are generated from the current synthetic e2e
`UiStateModel` and the `@vigilith/ui` renderers. Regenerate them after
intentional renderer or synthetic fixture changes with:

```sh
pnpm examples:write-fixtures
```

The fixture check is also part of `pnpm test` so CI fails when
`examples/local-synthetic-dev-ui/index.html`,
`examples/local-interactive-dev-ui-shell/index.html`, or
`examples/local-agent-kernel-inspector/index.html` drifts from renderer output.
The generation path must remain local-only: no network access, adapter calls,
persistence of sensitive content, or action execution.

When the dev UI changes, also scan the interactive shell for forbidden runtime
APIs such as `fetch`, `WebSocket`, `localStorage`, `sessionStorage`,
`document.cookie`, `navigator.clipboard`, `navigator.mediaDevices`,
`getUserMedia`, `getDisplayMedia`, `XMLHttpRequest`, `sendBeacon`, and
`indexedDB`.

Update `docs/permissions-model.md` if consent, confirmation, revocation, or
policy semantics change. Update `docs/security-readiness.md` before replacing
any synthetic, mock-only, or dry-run boundary with real sensing, adapter I/O,
persistence, or execution. Update `THIRD_PARTY_NOTICES.md` and
`docs/third-party-license-audit.md` only if a new dependency, asset, copied
material, or third-party reference is added.
