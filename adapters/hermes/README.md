# @vigilith/adapter-hermes

Unofficial compatibility boundary for delegating approved tasks to an external
Hermes Agent runtime. This package contains Vigilith-owned contracts only.

## Compliance

- **Corresponding third-party project:** Hermes Agent
- **License:** MIT at the audited upstream root, with separately licensed and
  restricted subdirectories
- **Current integration method:** Interface only; intended for a CLI or
  independent-process boundary
- **Third-party code copied:** No
- **Future compliant integration:** Recheck the exact upstream version and
  every relevant file license, exclude restricted skills and assets, preserve
  applicable notices, and keep the runtime external

It cannot grant permissions or authorize actions. It is not endorsed by or
affiliated with the upstream project.

## Current Behavior

`MockHermesAdapter` is the only implementation. Submission and cancellation
return `dry_run` results without starting a process, contacting a service,
reading tokens, or retaining task input. Any future real delegation must pass
through the Vigilith policy engine immediately before execution.

Its capability manifest declares high-risk external-runtime proposals,
mandatory confirmation, a `dry_run_only` execution contract with
`realExecutionAvailable: false`, a mock-only data boundary, and no policy
bypass. Action-like requests accept redacted input summaries only, never raw
prompts, messages, credentials, tokens, files, or ambient context.
