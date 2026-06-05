# Local Interactive Dev UI Shell

Static local app shell for interacting with the current `UiStateModel` during
development. Open `index.html` directly in a browser.

The shell is generated from `@vigilith/integration-contract` synthetic e2e
runner output and `@vigilith/ui`'s
`renderInteractiveDevUiShellHtml`. It is a checked-in development fixture, not
a desktop runtime, sensing surface, provider adapter, or action executor.

The page shows:

- safety boundary
- permission lifecycle
- confirmation reviews
- policy decision
- dry-run action
- audit timeline
- local intent log

All controls are local-only. Buttons may change in-page demo state or append a
local `UiIntent` record, but they do not request permissions, connect sensors,
call adapters, persist sensitive content, transmit data, or execute actions.
Approval does not execute.

Validate it with:

```sh
pnpm examples:typecheck
```
