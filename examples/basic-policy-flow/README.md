# Basic Policy Flow

Demonstrates the shape of routing a synthetic action proposal through a
caller-supplied policy evaluator. Example policy decisions use the UI-facing
core outcome vocabulary: `allowed`, `requires_confirmation`, or `blocked`.

The example always returns `execution: "not_executed"`. It does not implement
the policy engine, treat approval as execution authority, or perform any real
action.
