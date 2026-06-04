# @vigilith/action-router

Routes explicitly authorized actions to the correct executor.

## Responsibilities

- Match approved action types to registered executors.
- Enforce authorization constraints at dispatch time.
- Return auditable, user-readable results and failures.

The router must reject requests without a current `allow` authorization.
Concrete external executors belong in adapters or services.
