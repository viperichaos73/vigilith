# @vigilith/adapter-mcp

Provider-neutral boundary for exposing approved Model Context Protocol
resources and tools to Vigilith. This package contains Vigilith-owned contracts
only.

## Compliance

- **Corresponding third-party project:** Model Context Protocol specification;
  a concrete server or SDK must be identified separately
- **License:** No concrete third-party implementation is included or audited by
  this adapter
- **Current integration method:** Interface only
- **Third-party code copied:** No
- **Future compliant integration:** Audit the exact SDK, server, and transitive
  dependencies before use; record them in `THIRD_PARTY_NOTICES.md`; preserve
  required notices; and keep tool execution policy-authorized

Tool discovery is metadata, not permission to execute.

## Current Behavior

`MockMcpAdapter` lists no tools and returns `dry_run` for tool calls. It does
not connect to a server, discover real resources, read tokens, transmit input,
or execute tools. Every future real tool call must pass through the Vigilith
policy engine immediately before execution.

Its capability manifest declares high-risk tool-call proposals, mandatory
confirmation, a `dry_run_only` execution contract with
`realExecutionAvailable: false`, a mock-only data boundary, and no policy
bypass. Tool-call requests accept redacted input summaries only, never raw
prompts, tool payloads, resources, credentials, or tokens.
