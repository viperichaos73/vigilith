# Local Interactive Dev UI Shell

Static local app shell for interacting with the current `UiStateModel` during
development.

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

Preview it from the repository root:

```sh
pnpm dev:preview
```

The runner uses only Node built-ins, binds to `127.0.0.1`, and serves this
checked-in `index.html` fixture at `/` and `/index.html`. It does not read real
sensors, call adapters, execute actions, persist data, or contact external
network services.

To avoid starting a local HTTP server, print direct-open instructions instead:

```sh
pnpm dev:preview -- --file
```

You can also open `examples/local-interactive-dev-ui-shell/index.html` directly
in a browser.

Validate it with:

```sh
pnpm examples:typecheck
pnpm examples:check-fixtures
```

Regenerate the checked-in HTML after renderer or synthetic fixture changes with:

```sh
pnpm examples:write-fixtures
```

The fixture generation path is local-only. It re-renders synthetic mock state
and must not access the network, call adapters, persist sensitive content, or
execute actions.
