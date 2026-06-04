# Examples

Small, auditable examples for understanding Vigilith contracts without enabling
real sensors or actions:

- `basic-policy-flow`: routes a synthetic proposal through a supplied policy
  evaluator and records the decision without execution.
- `mock-context-flow`: minimizes explicit synthetic fixtures into local-only
  mock context.
- `dry-run-action-flow`: produces an audit-friendly preview that can never
  execute.
- `ambient-desktop-demo`: composes a complete synthetic desktop experience:
  explicit consent, minimized context, suggestion, policy decision, dry-run
  action, and audit timeline.

Examples use synthetic data only. They do not connect adapters, call services,
persist sensitive content, transmit data, or execute actions.

The ambient demo summary includes safety flags for real sensing, real action
execution, raw sensitive content, and performed effects so developers can verify
that the example teaches product state without adding product capability.

Validate all example TypeScript with:

```sh
pnpm examples:typecheck
```
