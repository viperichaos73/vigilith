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
