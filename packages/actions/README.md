# @vigilith/actions

Provider-neutral contracts for safe action proposals, intents, execution plans,
dry-run results, and mock-only adapter manifests.

## Safety Boundary

- An `ActionProposal` and `ActionIntent` describe a possible action; neither is
  authorization.
- Every action carries an ID, kind, type, scope, risk, purpose, creation time,
  and value-free `inputSummary`.
- `ActionRisk` mirrors the policy-memory/shared `RiskLevel` shape:
  `low`, `medium`, `high`, or `critical`. `unknown` and `unclassified` are not
  normal risk levels; use `ActionRiskFactor` or proposal validation failure,
  which resolves to `blocked`.
- `ActionInputSummary` stores counts only. Raw messages, prompts, secrets,
  tokens, credentials, or other sensitive input are not part of the contract;
  `normalizeActionInputSummary` rejects unredacted summaries.
- Real executors must receive a current policy decision immediately before
  execution.
- The included `DryRunActionExecutor` never performs an action, transmits
  input, reads credentials, or retains input. `executed` is always `false`.
- The shared safety floor preserves stricter policy decisions, requires
  confirmation for high-risk, external-communication, destructive, financial,
  credential, privacy-sensitive, arbitrary-code, system-configuration,
  physical-device, and sensitive-sensor proposals, and blocks critical,
  unknown-factor, or unclassified proposals.
- `createMockOnlyAdapterManifest` produces manifests that require policy
  evaluation, forbid bypass, expose only `dry_run_only` execution, disable
  external I/O, and reject raw sensitive input at the adapter boundary.

Concrete provider executors belong in adapters or services. This package does
not execute shell commands, send messages, make payments, delete files, modify
system settings, capture sensors, or call external services.
