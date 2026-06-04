# Dry-Run Action Flow

Creates an auditable preview report for a synthetic action candidate.

`wouldExecute` is always `false`. The example cannot click, message, pay,
delete files, modify settings, persist data, or communicate over a network.
Any future executable action must be evaluated by the policy engine immediately
before execution.
