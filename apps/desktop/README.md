# @vigilith/desktop

Framework-neutral placeholder for the future Vigilith desktop application.

## Current Responsibilities

- Describe a development-only app shell for consent, permission, ambient
  status, and audit views.
- Construct a complete synthetic ambient flow for product demonstrations.
- Expose a runtime placeholder that explicitly blocks real sensing and action
  capabilities.
- Publish a shell-level safety disclosure that says synthetic state is the only
  source and real sensing or action execution is unavailable.
- Keep the future pause, permission review, and audit review controls visible
  as inert UI intents.
- Model paused, active, review-required, and blocked shell states while keeping
  safety controls visible.
- Publish security notes suitable for display in developer builds.

## Trust Boundary

No desktop framework has been selected or connected. This package does not
capture screens, access cameras or microphones, click, send messages, make
payments, delete files, change system settings, persist sensitive data, or
transmit data.

The shell accepts UI state supplied by a caller and returns a presentation
model. Its controls emit no real actions, and its `safetyDisclosure` must be
rendered wherever the placeholder shell is shown. Any future action proposal
must pass through the policy engine immediately before execution.

`createSyntheticAmbientDesktopDemo` links a mock grant, minimized context
snapshot, event candidate, policy decision, dry-run action, and explainable
audit timeline. It uses fixture data only, marks raw sensitive content as not
included, and always reports zero performed effects.

Permission prompts in the synthetic demo are explicit, deniable, and revocable.
Approving a mock review does not execute an action; it only produces an intent
that a future owner would still need to validate through permissions and policy.

## Development

```sh
pnpm --dir apps/desktop test
```
