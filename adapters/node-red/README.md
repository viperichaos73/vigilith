# @vigilith/adapter-node-red

Unofficial compatibility boundary for an externally operated Node-RED
instance. This package contains Vigilith-owned contracts only.

## Compliance

- **Corresponding third-party project:** Node-RED
- **License:** Apache License 2.0 at the audited upstream root
- **Current integration method:** Interface only; intended for an external
  service/API boundary
- **Third-party code copied:** No
- **Future compliant integration:** Recheck the exact upstream version and
  applicable notices, keep Node-RED external, preserve required Apache-2.0
  notices for any distributed dependency, and do not use upstream trademarks
  or logos to brand Vigilith

The adapter must route action-like flow invocations through Vigilith policy
authorization. It is not endorsed by or affiliated with the upstream project.

## Current Behavior

`MockNodeRedAdapter` lists no flows and returns `dry_run` for invocations. It
does not connect to Node-RED, invoke a flow, read tokens, transmit payloads, or
retain payloads. Every future real invocation must pass through the Vigilith
policy engine immediately before execution.

Its capability manifest declares high-risk flow proposals, mandatory
confirmation, a `dry_run_only` execution contract with
`realExecutionAvailable: false`, a mock-only data boundary, and no policy
bypass. Flow invocation requests accept redacted input summaries only, never
raw payloads, credentials, or tokens.
