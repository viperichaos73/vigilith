# @vigilith/integration-contract

Synthetic end-to-end contract tests for the current integration branch.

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
