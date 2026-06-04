# @vigilith/adapter-open-interpreter

Unofficial external-process compatibility boundary for Open Interpreter. This
high-risk package intentionally contains only Vigilith-owned interfaces.

## Compliance

- **Corresponding third-party project:** Open Interpreter
- **License:** AGPL-3.0 at the audited upstream root
- **Current integration method:** Interface only; future integration may use a
  separately installed CLI, independent process, or external service
- **Third-party code copied:** No
- **Future compliant integration:** Keep Open Interpreter outside the Vigilith
  core repository and distribution, do not link or merge its source, recheck
  AGPL obligations for the exact integration design, and obtain explicit
  project-owner approval before accepting any copyleft obligation

Every execution request must carry current Vigilith authorization. This
adapter is not endorsed by or affiliated with the upstream project.

## Current Behavior

`MockOpenInterpreterExternalAdapter` returns `dry_run` for run and cancellation
requests. It does not start a process, execute shell commands, contact a
service, read tokens, transmit input, or retain input. Any future real request
must pass through the Vigilith policy engine immediately before execution;
dangerous requests must be blocked or require confirmation.

Its capability manifest declares critical external-runtime proposals,
mandatory confirmation, a `dry_run_only` execution contract with
`realExecutionAvailable: false`, a mock-only data boundary, and no policy
bypass. Execution requests accept redacted input summaries only, never raw
prompts, code, shell commands, files, credentials, tokens, or ambient context.
