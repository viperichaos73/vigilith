# @vigilith/core

Provider-neutral contracts for composing Vigilith's ambient agent loop.

## Responsibilities

- Define context, decision, event, memory, runtime, and lifecycle boundaries.
- Keep decisions inspectable and separate action proposals from authorization
  and execution.
- Provide deterministic test doubles that never capture, transmit, execute, or
  retain real user data.
- Remain free of concrete providers, sensors, policy engines, storage engines,
  and action executors.

## Agent Loop Boundary

An `AmbientAgent` receives a purpose-limited `ContextSnapshot` assembled under
active permission grants and may use a `DecisionLoop` to produce an
`AgentDecision`. A decision can stay quiet, offer a suggestion, or propose an
action. Proposed actions carry `requiresPolicyEvaluation: true`; they are not
authorized actions and must go through the policy engine immediately before
any executor receives them.

`EventBus` and `MemoryStore` are injected capabilities. Implementations must
enforce the permissions, destinations, scopes, and retention rules applicable
to the data they handle. The included `NoopMemoryStore` intentionally retains
nothing.

## Data And Retention

Context and proposed action inputs may contain sensitive user data. Callers
must minimize them, attach provenance and active permission grants, avoid raw
logging, and discard them by `expiresAt`. Core does not persist or transmit
context, decisions, events, or memories.

## Non-Goals

- Capturing screen, microphone, camera, chat, or device data.
- Authorizing or executing actions.
- Sending messages, issuing network requests, or running system commands.
- Defining provider-specific integrations or concrete storage.

Domain-specific behavior belongs in its owning package. Composition and
user-visible consent controls belong in an application layer.
