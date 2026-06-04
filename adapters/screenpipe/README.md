# @vigilith/adapter-screenpipe

Unofficial compatibility boundary for reading user-authorized observations
from an external Screenpipe installation. This package contains Vigilith-owned
contracts only.

## Compliance

- **Corresponding third-party project:** Screenpipe
- **License:** Non-`ee/` upstream code is primarily MIT; `ee/` and `ee/sdk/`
  use restrictive enterprise terms
- **Current integration method:** Interface only; intended for an external
  process or service API boundary
- **Third-party code copied:** No
- **Future compliant integration:** Recheck the exact upstream version, never
  copy or depend on `ee/` content without written authorization, preserve
  applicable MIT notices, and keep capture visibly user-authorized

The adapter must minimize observations for a declared purpose and preserve
provenance. It is not endorsed by or affiliated with the upstream project.

## Current Behavior

`MockScreenpipeAdapter` always returns an empty observation list. It does not
capture, query, read, retain, or transmit real screen or audio data. Any future
observation access requires visible user consent, active permissions, purpose
limitation, and documented retention.

Its capability manifest declares sensitive-observation queries, mandatory
confirmation, a `dry_run_only` execution contract with
`realExecutionAvailable: false`, a mock-only data boundary, and no policy
bypass. Any future query inputs must remain purpose-scoped metadata, not raw
screen, audio, OCR, transcript, or device-state content.
