# Third-Party Notices

Last reviewed: 2026-06-05

This file records third-party software incorporated into or directly depended
on by Vigilith, plus external projects referenced by compatibility adapters.
It does not replace the license files supplied by third parties.

## Incorporated Direct Dependencies

### TypeScript

- Package: `typescript`
- Installed version: `5.9.3`
- Upstream: https://github.com/microsoft/TypeScript
- License: Apache License 2.0
- Use in Vigilith: development-only TypeScript compiler
- Upstream notices: the installed package includes `LICENSE.txt` and
  `ThirdPartyNoticeText.txt`

If TypeScript or a derivative is redistributed with Vigilith, include its
applicable Apache-2.0 license, attribution notices, modified-file notices, and
upstream third-party notices.

## Development And CI Tooling

### GitHub Actions Checkout

- Action: `actions/checkout@v4`
- Reviewed tag: `v4`
- Upstream: https://github.com/actions/checkout
- License: MIT License
- Use in Vigilith: development-only CI source checkout step
- Source incorporated: no

### GitHub Actions Setup Node

- Action: `actions/setup-node@v4`
- Reviewed tag: `v4`
- Upstream: https://github.com/actions/setup-node
- License: MIT License
- Use in Vigilith: development-only CI Node.js setup step
- Source incorporated: no

## External Reference And Adapter Targets

Vigilith currently incorporates **no source code, prompts, assets, logos, or
substantial implementation portions** from the projects below. Their names are
used only for necessary compatibility descriptions. All such adapters are
unofficial and are not endorsed by the upstream projects.

| Project | Audited license boundary | Current Vigilith use | Source incorporated |
| --- | --- | --- | --- |
| Hermes Agent | Root MIT with separately licensed/restricted subdirectories | Optional external-runtime adapter interface | No |
| Node-RED | Apache-2.0 | Optional external-service adapter interface | No |
| Open Interpreter | AGPL-3.0 | Independent-process, CLI, or external-service adapter interface only | No |
| OpenClaw | Root MIT with third-party notices and subdirectory exceptions | Optional external-runtime adapter interface | No |
| Screenpipe | Non-`ee/` primarily MIT; `ee/` under restrictive enterprise terms | Optional external-process or service adapter interface | No |

The ActivityWatch, Home Assistant, and concrete MCP implementation licenses
have not yet been audited. Their adapter packages contain interfaces only and
must remain implementation-free until the exact upstream versions and license
boundaries are reviewed.

The detailed audit, local paths, reviewed commits, and use restrictions are in
`docs/third-party-license-audit.md`.

## Adding Third-Party Material

Before adding a dependency or incorporating any third-party material:

1. Review the exact file and package license boundary.
2. Confirm compatibility with Vigilith's license and distribution model.
3. Record the dependency, copyright attribution, required notices, and
   redistribution actions in this file.
4. Preserve all required license, copyright, patent, trademark, and NOTICE
   statements.
