# AGENTS.md

These rules apply to Codex and any other coding agent working in this
repository.

## Non-negotiable Rules

1. Preserve the zero-prompt, consent-first product model. Never add covert
   capture, hidden monitoring, or a permission bypass.
2. Treat screen content, messages, audio, video, device state, credentials, and
   token balances as sensitive data.
3. Default to local processing and minimal retention. Any remote transmission
   or persistence must be explicit, documented, and policy-controlled.
4. Route every proposed action through the policy engine before execution.
   High-impact, destructive, financial, external-communication, credential, and
   privacy-sensitive actions must require confirmation.
5. Keep provider-specific code in `adapters/` or `services/`. Core packages must
   remain provider-neutral.
6. Do not copy third-party project code into Vigilith. Integrate through small,
   documented interfaces and honor upstream licenses.
7. Do not introduce real sensor capture or action execution in placeholders
   without tests, visible status, revocation controls, and updated permission
   documentation.

## License Compliance

License compliance takes priority over implementation convenience.

1. Before referencing any third-party project, dependency, file, prompt,
   asset, or implementation, inspect its applicable `LICENSE`, `NOTICE`,
   `COPYING`, `THIRD_PARTY_NOTICES`, README license statements, and package
   metadata.
2. Treat license scope per file and directory. A permissive root license does
   not override a more specific subdirectory, file-level, asset, or dependency
   license.
3. Never copy, modify, merge, or redistribute code or assets with an unknown,
   missing, unclear, or incompatible license.
4. Never remove or weaken copyright, attribution, patent, trademark, license,
   modification, or NOTICE statements.
5. Record every added third-party dependency and every incorporated or adapted
   third-party portion in `THIRD_PARTY_NOTICES.md` before finishing the change.
6. Update `docs/third-party-license-audit.md` when a referenced project's
   license boundary, reviewed commit, or intended use changes.
7. Do not merge GPL, AGPL, LGPL, MPL, source-available, or other copyleft or
   restrictive-license code into the Vigilith core repository. Use an
   independent process, external service, CLI, or optional adapter instead.
   GPL or AGPL code may be merged only after the project owner explicitly
   approves it and accepts the applicable source-disclosure obligations.
8. Prefer clean, original interfaces and implementations over copying even
   when a permissive license would allow copying. If permissively licensed code
   is copied, preserve its full required notices and identify the source.
9. Use third-party project names only for necessary compatibility descriptions
   such as “adapter for X”. Do not use upstream logos, brand assets, or names
   to market Vigilith, and never imply endorsement or official status.
10. Do not copy source, prompts, skills, assets, or implementation portions
    from sibling reference repositories unless the user explicitly requests
    it after a documented per-file license review.

## Engineering Conventions

- Prefer TypeScript with strict types and small explicit contracts.
- Keep package public APIs in `src/index.ts`; avoid importing another package's
  internal files.
- Make dependencies flow toward provider-neutral domain packages, never from
  core logic into a concrete adapter.
- Add or update a package README whenever its responsibilities, trust boundary,
  inputs, outputs, or non-goals change.
- Avoid ambient singletons and hidden side effects. Pass capabilities and
  dependencies explicitly.
- Represent timestamps as ISO 8601 strings at package boundaries.
- Never log raw sensitive context, secrets, access tokens, or full prompts.
- Add tests with behavior changes. Include policy and failure-path tests for
  any feature that can take action.

## Before Finishing Work

- Run `pnpm typecheck`.
- Confirm new behavior respects `docs/permissions-model.md`.
- Confirm third-party dependencies and incorporated material are recorded in
  `THIRD_PARTY_NOTICES.md`.
- Document new integrations, data flows, retention, and required permissions.
- Call out any security, privacy, or consent tradeoffs in the change summary.
