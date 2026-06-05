# Synthetic E2E Demo

Runs the reusable synthetic end-to-end demo runner from
`@vigilith/integration-contract`.

## Inputs

- `actionKind`: optional synthetic fixture action, defaulting to
  `create_local_draft`.
- `actionRiskFactors`: optional synthetic risk-factor override for fail-closed
  examples such as `unknown` or `unclassified`.
- `actionGrantExpiresAt` and `actionGrantRevokedAt`: optional synthetic action
  grant state overrides for expired or revoked examples.
- `occurredAt`, `windowStartsAt`, and `windowEndsAt`: deterministic ISO
  timestamps for fixture evaluation.
- `purpose`: defaults to `synthetic-assist`.
- `observationSummary` and `eventSummary`: minimized synthetic text used by the
  demo UI.
- `output`: `ui_state` for a typed `UiStateModel`, or `demo_result` for the
  full runner result.

## Outputs

- `syntheticE2eDemoUiState`: `Promise<UiStateModel>` for UI development.
- `syntheticE2eDemoResult`: `Promise<SyntheticE2eDemoResult>` with the
  synthetic perception, context, event, policy, action-router, and UI outputs.
- `syntheticE2eDemoSummary`: a compact promise containing safety flags and
  counts for examples or local smoke checks.

## Safety Boundary

The runner uses caller-supplied synthetic fixtures only. It never connects real
sensing, desktop APIs, action adapters, network, file-system persistence, user
accounts, credentials, token balances, or external services.

All action proposals still pass through `@vigilith/policy-engine` via
`@vigilith/action-router`, and final action results remain dry-run only with
`executed: false`. Context is minimized to summaries and metadata in process
memory; payload references are not included in observations emitted from
perception, context snapshots, or UI state.

Validate it with:

```sh
pnpm examples:typecheck
```
