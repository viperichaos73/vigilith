# @vigilith/adapter-home-assistant

Unofficial compatibility boundary for observing and controlling approved Home
Assistant entities. This package contains Vigilith-owned contracts only.

## Compliance

- **Corresponding third-party project:** Home Assistant
- **License:** Not covered by the current five-project local audit; treat as
  unknown until the exact upstream component and license boundary are reviewed
- **Current integration method:** Interface only
- **Third-party code copied:** No
- **Future compliant integration:** Audit the exact API/client dependency
  before implementation, prefer an external service API, preserve required
  notices, and avoid upstream branding

Physical-device actions can have significant consequences. Every service call
must be narrowly scoped and authorized immediately before execution. This
adapter is not endorsed by or affiliated with the upstream project.

## Current Behavior

`MockHomeAssistantAdapter` returns an explicitly mock unavailable state and
`dry_run` service-call results. It does not connect to Home Assistant, control
a device, read tokens, or transmit data. Every future real service call must
pass through the Vigilith policy engine immediately before execution and
high-impact device actions must require confirmation.

Its capability manifest declares device proposals, mandatory confirmation, a
`dry_run_only` execution contract with `realExecutionAvailable: false`, a
mock-only data boundary, and no policy bypass. Service-call requests accept
redacted input summaries only, never raw tokens, device secrets, or sensitive
home state.
