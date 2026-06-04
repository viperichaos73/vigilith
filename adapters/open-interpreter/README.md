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
