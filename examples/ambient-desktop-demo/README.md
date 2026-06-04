# Ambient Desktop Demo

This example composes the framework-neutral desktop shell with a complete
synthetic ambient flow:

```text
mock grant
  -> minimized mock context
  -> mock event candidate
  -> mock policy decision: requires_confirmation
  -> dry-run action: review required
  -> explainable audit timeline
```

The demo exposes why intervention was suggested, which grant was used, what
context was omitted, and why the action did not execute. It reports zero
performed effects and does not access a desktop framework, operating-system
API, sensor, network, file system, or external service.

The audit timeline may display that policy review was "asked" for readability,
but the core `PolicyDecisionModel.outcome` value is `requires_confirmation`.

Validate it with:

```sh
pnpm examples:typecheck
```
