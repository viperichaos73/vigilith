# Local Readiness Dashboard

Static local page for inspecting runtime readiness gates without connecting any
real capability.

Open `index.html` directly in a browser. The page is generated from
`@vigilith/core`'s `createRuntimeReadinessGates()` output and `@vigilith/ui`'s
provider-neutral readiness dashboard renderer. The checked-in HTML is a
generated fixture snapshot for local review, not a runtime bridge.

This example is development-only:

- provider-neutral readiness view
- static renderer only
- no real sensing
- no model invocation
- no adapter I/O
- no persistent memory
- no action execution
- milestone roadmap contract only
- pause, revoke, and blocked states fail closed

The dashboard shows all five runtime gate categories, their readiness status,
future-work eligibility, missing requirements, visible controls, policy
requirements, audit requirements, retention requirements, current milestone
stage, next milestone, and next missing critical milestone conditions. It is a
route map for what must be built later; it does not request permissions,
persist sensitive content, transmit data, call providers, call adapters, invoke
models, or execute actions.

Validate it with:

```sh
pnpm examples:typecheck
pnpm examples:check-fixtures
```

Regenerate the checked-in HTML after renderer or readiness-gate changes with:

```sh
pnpm examples:write-fixtures
```
