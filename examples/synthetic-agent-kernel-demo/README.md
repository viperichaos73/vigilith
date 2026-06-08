# Synthetic Agent-Kernel Demo

Exports the reusable synthetic agent-kernel runner from
`@vigilith/integration-contract`.

## Outputs

- `syntheticAgentKernelResult`: `Promise<SyntheticAgentKernelResult>` with the
  planner draft, capability lookup, task-graph dry-run result, runtime audit
  trace, runtime audit summary, invocation counts, and safety boundary.
- `syntheticAgentKernelSummary`: `Promise<SyntheticAgentKernelSummary>` with a
  compact typed summary for local smoke checks.
- `syntheticAgentKernelCompactView`: a smaller promise that keeps only the
  policy outcome, task-graph status, execution safety flags, and invocation
  counts.

## Safety Boundary

The demo uses synthetic metadata only. It does not invoke a model, adapter,
runtime, or executor, and it does not perform real sensing, persistence,
transmission, or action execution.

Planner output remains plan-only, capability lookup remains manifest-only, task
graph execution remains dry-run-only, runtime audit trace storage remains
in-memory-only, `policyEvaluationRequired` stays `true`, `executed` stays
`false`, performed effects stay `0`, and raw sensitive content is never
included.

Validate it with:

```sh
pnpm examples:typecheck
```
