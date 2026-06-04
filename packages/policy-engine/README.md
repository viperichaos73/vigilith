# @vigilith/policy-engine

The mandatory authorization boundary for every proposed Vigilith action.

## Responsibilities

- Evaluate active permission grants, action risk, scope, and constraints.
- Return `deny`, `ask`, or `allow` with a clear reason.
- Treat unknown risk and stale authorization conservatively.

No executor may bypass this package. The policy engine evaluates authorization;
it does not perform the action itself.
