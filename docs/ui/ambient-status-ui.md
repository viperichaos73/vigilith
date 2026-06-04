# Ambient Status UI

Ambient status gives the user an immediate, persistent answer to what Vigilith
is doing now.

## Required Information

- Safety boundary: synthetic state only, no real sensing, and no real action
  execution when shown in development placeholders
- Current mode: paused, active, review required, blocked, or idle
- Active source labels
- Pending permission prompt count
- Last activity and last update timestamps when available
- A prominent pause control
- Direct navigation to permission review, revocation, and the audit log

## Always-Visible Controls

Pause or resume, permission review and revocation, and audit inspection must
remain visible in every ambient state. A review-required or blocked banner must
explain why the state changed and must not hide these controls.

Controls emit intents only. The desktop shell must not treat a click as
permission, policy approval, or authority to execute an action.

## Safety Boundary

Status must reflect actual capability state and must not imply that a sensor,
integration, or action executor is connected when it is not. Mock and
development state must be visibly labeled.

The current desktop app shell is a presentation placeholder. Its controls are
inert intent models, and its runtime cannot sense, persist, transmit, or execute
actions. Renderers must keep the placeholder safety disclosure visible next to
the ambient state so a mock active or review-required state is not mistaken for
real desktop capability.
