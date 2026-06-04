# Audit Log UI

The audit log explains what Vigilith proposed, what policy decided, and what
happened without exposing unnecessary sensitive context.

## Explainability Requirements

Every ambient intervention timeline must make it possible to answer:

- Which active, revocable grants were used?
- Which minimized context was included and intentionally omitted?
- Why was an intervention candidate created now?
- Which policy outcome and rule applied?
- Why was an action allowed, blocked, sent for review, or kept as a dry run?
- What effects, if any, actually occurred?

Related consent, context, event, policy, and action records should use stable
identifiers so the UI can show the full reasoning chain without duplicating raw
context.

## Required Information

- Timestamp and stable audit item identifier
- Category: consent, context, event, policy, action, or system
- Concise title and minimized summary
- Outcome: informational, allowed, asked, denied, or dry-run
- Risk level
- Visible indication that sensitive details were redacted
- Omission explanation when context was intentionally excluded

## Safety Boundary

Audit summaries must not contain raw screen content, messages, audio,
credentials, access tokens, full prompts, or other unnecessary sensitive data.
Context snapshots and audit entries must explain what was included and what was
omitted without showing the raw sensitive content. The log must distinguish
proposals, dry runs, denied actions, and executed actions so the UI never
overstates what happened.

The audit entry point must remain visible in paused, active, review-required,
and blocked states. A dry-run timeline must explicitly report zero performed
effects.

The current mock audit log contains synthetic dry-run records only and is held
in memory.
