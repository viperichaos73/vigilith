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
pnpm lint
pnpm build
pnpm --recursive --if-present test
pnpm examples:typecheck
```

`lint` currently performs the repository's strict TypeScript static check. A
separate linter has not been selected. `build` verifies the current source
skeleton without producing desktop binaries. Root `typecheck`, `lint`, and
`build` include the dedicated examples TypeScript project.

Package tests can be run directly while iterating:

```sh
pnpm --dir packages/ui test
pnpm --dir apps/desktop test
pnpm examples:typecheck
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
