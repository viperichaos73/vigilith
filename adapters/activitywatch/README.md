# @vigilith/adapter-activitywatch

Unofficial compatibility boundary for reading user-authorized activity
metadata from ActivityWatch. This package contains Vigilith-owned contracts
only.

## Compliance

- **Corresponding third-party project:** ActivityWatch
- **License:** Not covered by the current five-project local audit; treat as
  unknown until the exact upstream version and license boundary are reviewed
- **Current integration method:** Interface only
- **Third-party code copied:** No
- **Future compliant integration:** Perform and document a full license audit
  before adding an implementation or dependency, prefer an external service
  boundary, preserve required notices, and avoid upstream branding

It does not own attention inference or permissions. It is not endorsed by or
affiliated with the upstream project.

## Current Behavior

`MockActivityWatchAdapter` always returns an empty event list. It does not
connect to ActivityWatch, read real activity, retain data, or transmit data.
Any future observation access requires active permissions, purpose limitation,
and documented retention.

Its capability manifest declares activity-metadata queries, mandatory
confirmation, a `dry_run_only` execution contract with
`realExecutionAvailable: false`, a mock-only data boundary, and no policy
bypass. Any future query inputs must remain purpose-scoped metadata, not raw
sensitive activity content.
