# Integrations

Vigilith integrations are optional compatibility boundaries for external
systems. Provider-specific contracts and implementations belong in
`adapters/` or `services/`; they must not enter provider-neutral core packages.

## Current State

All adapters currently contain Vigilith-owned interfaces and deterministic
mocks only. They do not connect to external services, execute tools or
commands, capture sensors, read credentials, transmit data, control devices,
send messages, make payments, delete files, or change system settings.
Action-like mock methods return `dry_run`; observation mocks return empty or
explicitly mock data. Adapter action inputs accept redacted input summaries
only, never raw screen content, messages, prompts, credentials, tokens, audio,
video, device state, or payload values.

Each adapter exposes a capability manifest with:

- supported action kinds;
- a conservative risk floor;
- `requiresConfirmation: true`;
- a `dry_run_only` execution contract with `realExecutionAvailable: false`;
- a `mock_only` data boundary that forbids external I/O, retention, and raw
  sensitive input;
- an explicit requirement for policy evaluation with policy bypass disabled.

## Policy Boundary

An adapter cannot grant permission or authorize an action. Every future real
action must pass through the Vigilith policy engine immediately before
execution. High-risk actions must be blocked or require explicit user
confirmation. Critical, unknown, unclassified, stale, or insufficiently scoped
actions must fail closed. In the actions contract, `unknown` and
`unclassified` are risk factors or validation failures, not normal risk
levels. External communication, destructive, financial, credential,
privacy-sensitive, arbitrary-code, system-configuration, physical-device, and
sensitive-sensor actions must require confirmation or be blocked by policy.

## Policy-Memory Contract Gap

The integration branch can directly use these current contracts:

- four-level action risk: `low`, `medium`, `high`, `critical`;
- redacted `ActionInputSummary` with no raw sensitive input;
- router-canonical outcomes: `blocked`, `requires_confirmation`, `allowed`;
- `ActionExecutionPlan.executionMode: "dry_run"` and `executed: false`;
- adapter manifests with `mock_only`, `dry_run_only`, `policy.evaluationRequired:
  true`, and `policy.bypassAllowed: false`.

The policy-memory adapter still needs to supply or translate:

- authoritative sensitivity taxonomy beyond the router's risk-factor-derived
  draft mapping;
- authoritative data-boundary rules for allowed destinations, retention, and
  persistence;
- impact records that match policy-memory's final `ActionRequest` shape;
- active permission grant identifiers and revoked/expired grant handling;
- confirmation receipt identifiers, freshness, and scope validation;
- stale authorization checks immediately before any future real execution.

Mapping guidance for this branch:

- Map external policy-source `deny`, `ask`, and `allow` only at the source
  adapter boundary. Inside the router, use `blocked`,
  `requires_confirmation`, and `allowed`.
- Map unknown or unclassified upstream classifications to `ActionRiskFactor`
  values and let the router fail closed; do not encode them as `ActionRisk`.
- Map raw adapter payloads to redacted summaries before creating an
  `ActionProposal`; do not pass raw screen content, messages, prompts,
  credentials, tokens, audio, video, device state, or tool payloads into the
  router.
- Keep real I/O out of adapters until policy-memory grants, confirmations,
  retention, revocation, visible status, and tests are implemented.

Real integrations must also document:

- required permissions and revocation behavior;
- sensitive inputs and allowed destinations;
- retention and deletion behavior;
- visible execution status and confirmation requirements;
- exact third-party dependencies, license boundaries, and notices.

No third-party project code, prompts, assets, logos, or implementation portions
are copied into these adapters.
