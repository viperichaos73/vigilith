# Architecture

Vigilith separates sensing, understanding, deciding, authorizing, and acting so
that no model or integration receives unchecked authority.

## Intended Flow

```text
services + adapters
        |
        v
   perception -> event-detector -> context-engine -> decision-engine
                                                     |
                                                     v
                                                policy-engine
                                                     |
                                      deny / ask / allow
                                                     |
                                                     v
                                               action-router
```

The desktop app will host user-visible consent, status, confirmation, and
audit interfaces. Memory is available to context and decision components only
through explicit scopes and retention rules.

## Boundaries

- `packages/core` contains shared provider-neutral contracts.
- `packages/perception` normalizes raw observations into bounded signals.
- `packages/event-detector` detects meaningful changes or situations.
- `packages/context-engine` assembles relevant, minimized context.
- `packages/decision-engine` proposes whether and how to intervene.
- `packages/policy-engine` is the mandatory authorization boundary.
- `packages/memory` stores and retrieves scoped, retention-aware memories.
- `packages/action-router` dispatches authorized actions.
- `packages/ui` defines framework-neutral interaction models.
- `services` expose local sensing or capability contracts.
- `adapters` isolate external systems and protocols.

## Adapter Policy

Adapters contain Vigilith-owned compatibility contracts, not vendored
third-party implementations. High-risk or copyleft projects must remain behind
an independent-process, CLI, or external-service boundary. Every adapter README
records its audited license status and future integration requirements.

## Dependency Direction

Core domain packages must not depend on concrete adapters or services.
Composition belongs in an application layer such as `apps/desktop`. External
integrations implement contracts exposed by provider-neutral packages.

## Current State

All implementations are placeholders. No real observation, storage, model
invocation, or action execution occurs yet.
