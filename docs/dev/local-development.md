# Local Development

Vigilith is currently a TypeScript monorepo skeleton. The desktop workspace and
examples use synthetic state only; no real sensing or action runtime is
available.

## Requirements

- Node.js 20 or newer
- pnpm 10.12.1 or a compatible pnpm 10 release

## Setup

```sh
pnpm install
```

Installing dependencies is a supply-chain change. Review changes to
`pnpm-lock.yaml` and `THIRD_PARTY_NOTICES.md` before committing any new or
updated dependency.

## Validation

Run the full local validation set before finishing a change:

```sh
pnpm typecheck
pnpm test
pnpm examples:typecheck
pnpm examples:check-fixtures
```

`pnpm typecheck` runs the root TypeScript project and then
`pnpm examples:typecheck`. `pnpm test` runs `pnpm --recursive --if-present
test`, script tests, and `pnpm examples:check-fixtures`. `pnpm build` is
available as an alias for `pnpm typecheck`; a separate linter has not been
selected.

Package tests can be run directly while iterating:

```sh
pnpm --dir packages/ui test
pnpm --dir apps/desktop test
pnpm examples:typecheck
pnpm examples:write-fixtures
```

## Local Preview

Preview the checked-in interactive dev UI shell:

```sh
pnpm dev:preview
```

The runner uses only Node built-ins, binds only to `127.0.0.1`, and serves only
`examples/local-interactive-dev-ui-shell/index.html`. It is a development
fixture preview, not a sensing surface, adapter host, persistence layer, or
action executor.

To avoid starting a local HTTP server, print a browser-open path instead:

```sh
pnpm dev:preview -- --file
```

## Safety Defaults

- Use explicit synthetic fixtures for UI and examples.
- Surface the `SafetyBoundaryModel` or desktop `safetyDisclosure` whenever a
  placeholder view is rendered.
- Do not connect Electron, Tauri, sensors, operating-system APIs, adapters, or
  action executors in development placeholders.
- Do not log raw sensitive context, credentials, or full prompts.
- Treat UI responses as intents. Future executable actions must pass through
  the policy engine immediately before execution.
- Keep data in process memory unless persistence and retention are explicitly
  designed, documented, and approved.
- Keep pause, permission review and revocation, and audit entry points visible
  in paused, active, review-required, and blocked states.

## Reading the Synthetic Demo

The ambient desktop demo is a contract walkthrough, not a product capability
demo. It intentionally moves through consent, minimized context, suggestion,
policy, dry-run action, and audit timeline while reporting:

- real sensing unavailable;
- real action execution unavailable;
- raw sensitive content omitted;
- zero performed effects;
- local-memory-only fixture data.

`examples/synthetic-e2e-demo` exposes the reusable integration-contract runner.
`examples/local-synthetic-dev-ui` renders that runner's `UiStateModel` to a
checked-in static HTML fixture for local review. The fixture contains no script
and is not a desktop runtime. `examples/local-interactive-dev-ui-shell` renders
the same state as checked-in interactive HTML whose script is constrained to
in-page state and local intent records. Regenerate both fixtures after
intentional renderer changes with `pnpm examples:write-fixtures`.

## Development Roadmap

The next implementation sequence is:

1. Add confirmation UI that records explicit review and revocation-aware
   receipt state without treating approval as execution.
2. Add real capability adapters only after permission lifecycle, visible
   status, retention, revocation, policy gating, and failure-path tests are in
   place.
