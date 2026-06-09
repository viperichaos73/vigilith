# Local Agent Kernel Inspector

Static local page for inspecting the agent-kernel presentation model without
wiring any runner, model, adapter, sensor, or executor.

Open `index.html` directly in a browser. The page is generated from
`@vigilith/integration-contract`'s
`createSyntheticAgentKernelInspectorModel` helper and `@vigilith/ui`'s
`renderAgentKernelInspectorHtml`. The checked-in HTML is a generated synthetic
fixture snapshot for local review, not a live agent kernel runtime. The UI
package still exports `mockAgentKernelInspectorModel`; contract tests keep it
aligned with the runner-derived inspector model to avoid long-term drift.

This example is development-only:

- synthetic/dry-run data only
- synthetic fixtures only
- no sensing
- no adapter
- no model
- no execution
- approval does not execute

The inspector shows planner draft, capability lookup, task graph nodes,
policy/dry-run result, and runtime audit trace summary using redacted local
fixture data. Disabled review controls are intent-only placeholders. They do
not issue confirmation receipts, request permissions, persist sensitive
content, transmit data, call adapters, call models, or execute actions.

Validate it with:

```sh
pnpm examples:check-fixtures
```

Regenerate the checked-in HTML after renderer or synthetic fixture changes
with:

```sh
pnpm examples:write-fixtures
```

The fixture generation path is local-only. It renders synthetic UI state and
must not access the network, call adapters, persist sensitive content, invoke a
model, connect a live runner, or execute actions.
