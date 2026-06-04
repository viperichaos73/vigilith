# Vigilith

Vigilith is a **zero-prompt ambient AI agent**. Instead of waiting for a chat
prompt, it observes user-approved context, detects situations where help may be
useful, decides whether intervention is justified, and routes actions through a
permission-aware policy layer.

This repository currently contains only an extensible monorepo skeleton. It
does not yet capture screens, record audio or video, connect accounts, or
execute real-world actions.

## Principles

- **Consent before sensing:** every sensor and integration is explicit,
  inspectable, and revocable.
- **Least privilege:** adapters and actions receive only the capabilities they
  need.
- **Risk-aware autonomy:** low-risk actions may run automatically when policy
  allows; higher-risk actions require confirmation.
- **Local-first boundaries:** raw context should remain on-device unless the
  user explicitly permits another destination.
- **Explainability:** proactive suggestions and actions must be attributable to
  context, policy, and a decision.
- **Replaceable integrations:** external projects and providers live behind
  adapters rather than defining the core architecture.

## Vigilith, OpenClaw, and Hermes

Vigilith is the ambient orchestration and safety layer: it focuses on ongoing
perception, event detection, context assembly, intervention decisions,
permissions, and action routing.

OpenClaw and Hermes are treated as optional external agent runtimes that
Vigilith may ask to plan or execute a task. They are not copied into this
repository and are not required by the core. Their exact capabilities can
evolve independently because Vigilith communicates with them through adapters.

In short: Vigilith decides **when help is appropriate and what is permitted**;
an integrated runtime such as OpenClaw or Hermes may help decide **how an
approved task is carried out**.

All third-party names are used only to describe compatibility. Vigilith's
adapters are unofficial, are not endorsed by upstream projects, and do not use
their logos or brand assets.

## Repository Layout

| Area | Responsibility |
| --- | --- |
| `apps/desktop` | Future Tauri or Electron desktop shell |
| `packages` | Provider-neutral domain logic and UI contracts |
| `adapters` | Interface-only boundaries for third-party systems and protocols |
| `services` | Sensor and capability service contracts |
| `docs` | Product, architecture, and permission decisions |
| `examples` | Future integration and usage examples |

## Getting Started

Requirements: Node.js 20+ and pnpm 10+.

```sh
pnpm install
pnpm typecheck
```

See [docs/architecture.md](docs/architecture.md) for the intended data flow and
[docs/third-party-license-audit.md](docs/third-party-license-audit.md) for
third-party reference boundaries. Read [AGENTS.md](AGENTS.md) before
contributing with an AI coding agent.
