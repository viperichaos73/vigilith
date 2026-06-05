# Local Synthetic Dev UI

Static local page for inspecting the existing `UiStateModel` without wiring any
runtime capability.

Open `index.html` directly in a browser. The page is generated from
`@vigilith/integration-contract`'s synthetic e2e runner output and
`@vigilith/ui`'s `renderSyntheticDevUiHtml`. The checked-in HTML is a generated
synthetic fixture snapshot for local review, not a desktop runtime or live
renderer.

This example is development-only:

- synthetic fixtures only
- no real sensing
- no real adapter I/O
- no real action execution
- approval does not execute

The disabled approval and denial controls are presentation placeholders. They
do not request permissions, persist sensitive content, transmit data, or execute
actions.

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
