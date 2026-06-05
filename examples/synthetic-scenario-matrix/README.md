# Synthetic Scenario Matrix

Exports compact summaries for the reusable integration-contract synthetic
runner across consent-first policy outcomes:

- `allowed`
- `requires_confirmation`
- `blocked`
- `revoked`
- `expired`
- `unknown/unclassified`

## Outputs

- `syntheticScenarioDefinitions`: the static scenario list.
- `syntheticScenarioMatrixSummary`: `Promise<readonly SyntheticE2eScenarioSummary[]>`
  with policy outcome, retention, permission lifecycle state, confirmation
  review, receipt preview safety flags, `executed: false`, audit count, and
  safety boundary flags.
- `syntheticScenarioPolicyOutcomes`: a smaller promise for quick local smoke
  checks.

## Safety Boundary

The matrix uses only in-process synthetic fixtures from
`@vigilith/integration-contract`. It does not connect real sensing, real action
adapters, network, file-system persistence, user accounts, credentials, token
balances, or external services.

Every scenario still routes the action proposal through the policy engine via
the dry-run action router. Final action results keep `executed: false`, the
execution plan keeps `executed: false`, UI approval only emits intent, and
performed effects remain empty.

Validate it with:

```sh
pnpm examples:typecheck
```
