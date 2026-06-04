# @vigilith/adapter-openclaw

Unofficial compatibility boundary for delegating approved tasks to an external
OpenClaw runtime. This package contains Vigilith-owned contracts only.

## Compliance

- **Corresponding third-party project:** OpenClaw
- **License:** MIT at the audited upstream root, with third-party notices and
  separately licensed subdirectories
- **Current integration method:** Interface only; intended for an external
  runtime boundary
- **Third-party code copied:** No
- **Future compliant integration:** Recheck the exact upstream version and
  per-file license boundary, propagate applicable notices, keep context
  purpose-limited, and avoid upstream logos or branding

It must not decide when to intervene, bypass policy evaluation, or receive
unrestricted ambient context. It is not endorsed by or affiliated with the
upstream project.

## Current Behavior

`MockOpenClawAdapter` is the only implementation. Submission and cancellation
return `dry_run` results without starting a runtime, contacting a service,
reading tokens, or retaining task input. Any future real delegation must pass
through the Vigilith policy engine immediately before execution.

Its capability manifest declares high-risk external-runtime proposals,
mandatory confirmation, a `dry_run_only` execution contract with
`realExecutionAvailable: false`, a mock-only data boundary, and no policy
bypass. Action-like requests accept redacted input summaries only, never raw
prompts, messages, credentials, tokens, files, or ambient context.
