# Examples

Small, auditable examples for understanding Vigilith contracts without enabling
real sensors or actions:

- `basic-policy-flow`: routes a synthetic proposal through a supplied policy
  evaluator and records the decision without execution.
- `mock-context-flow`: minimizes explicit synthetic fixtures into local-only
  mock context.
- `dry-run-action-flow`: produces an audit-friendly preview that can never
  execute.
- `synthetic-e2e-demo`: runs the reusable integration-contract demo runner and
  exposes either typed `UiStateModel` or the full synthetic demo result.
- `synthetic-scenario-matrix`: runs the same synthetic runner across compact
  policy outcome examples: allowed, requires confirmation, blocked, revoked,
  expired, and unknown/unclassified.
- `ambient-desktop-demo`: composes a complete synthetic desktop experience:
  explicit consent, minimized context, suggestion, policy decision, dry-run
  action, and audit timeline.
- `local-synthetic-dev-ui`: renders the integration-contract synthetic runner's
  `UiStateModel` as a generated static local HTML fixture for development
  review.

Examples use synthetic data only. They do not connect adapters, call services,
persist sensitive content, transmit data, or execute actions.

The ambient demo summary includes safety flags for real sensing, real action
execution, raw sensitive content, and performed effects so developers can verify
that the example teaches product state without adding product capability.

The scenario matrix exposes a compact summary per row with policy outcome,
dry-run status, `executed: false`, audit count, and safety boundary flags.
Revoked and expired rows simulate permission grant state only; they do not
change real permissions or connect any capture/action capability.

The local synthetic dev UI is also fixture-only. Its visible review controls
are disabled, and approval does not execute.

Validate all example TypeScript with:

```sh
pnpm examples:typecheck
```
