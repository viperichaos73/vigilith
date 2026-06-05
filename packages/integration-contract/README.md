# @vigilith/integration-contract

Synthetic end-to-end contracts and a reusable demo runner for the current
integration branch.

The package composes only mock and dry-run components:

- mock permission grants
- synthetic observations
- mock event candidates
- minimized context snapshots
- policy-engine evaluation
- dry-run action routing
- framework-neutral `UiStateModel` and audit models

It does not read real sensors, call real desktop APIs, transmit data, persist raw
context, or execute actions. The tests assert that every action proposal requires
policy evaluation and that final action results keep `executed: false`.

## Synthetic Demo Runner

`runSyntheticE2eDemo()` is the reusable runner for dev UI and examples. By
default it returns `Promise<UiStateModel>`. Passing `{ output: "demo_result" }`
returns the full `SyntheticE2eDemoResult`.

Inputs:

- `actionKind`: one of the built-in synthetic action fixtures, defaulting to
  `create_local_draft`.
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
