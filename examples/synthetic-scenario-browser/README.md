# Synthetic Scenario Browser

Exports a dev-UI-friendly browser model for the reusable
`@vigilith/integration-contract` synthetic scenario matrix.

The browser lists the canonical safety states:

- `allowed`
- `requires_confirmation`
- `blocked`
- `revoked`
- `expired`
- `unknown/unclassified`

## Outputs

- `syntheticScenarioBrowserModel`: `Promise<SyntheticScenarioBrowserModel>`
  with ordered scenarios, one group per safety state, and shared safety flags.
- `syntheticScenarioBrowserScenarioOrder`: the stable display order.
- `syntheticScenarioBrowserRows`: the ordered scenario summaries.
- `syntheticScenarioBrowserCards`: compact card-ready rows for development UI.

Each scenario includes policy outcome, dry-run status, `executed: false`,
retention, grant state, confirmation review summary, and safety boundary.

## Safety Boundary

The browser is a presentation helper over synthetic fixtures only. It does not
connect real sensing, network, file-system persistence, user accounts,
credentials, token balances, or action execution.

Every row comes from the integration-contract dry-run router. Approval controls
are modeled as intent-only review state and do not execute actions.

Validate it with:

```sh
pnpm examples:typecheck
```
