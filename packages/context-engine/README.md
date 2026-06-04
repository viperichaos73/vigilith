# @vigilith/context-engine

Builds purpose-limited context snapshots for a specific detected event.

## Responsibilities

- Select only context relevant to the current purpose.
- Apply sensitivity, freshness, and retention constraints.
- Produce inspectable snapshots for decisions and explanations.

It should minimize context rather than accumulate an unrestricted global
prompt.
