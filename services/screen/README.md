# @vigilith/service-screen

Provider-neutral contract for explicit, permission-bound screen snapshots.

`MockScreenService` only returns caller-supplied fixtures matching the requested
display, purpose, and permission grant. It does not call a screen capture API,
record a screen, inspect a window, or persist images.

No real screen collection is implemented.

A future real implementation must first pass through the permission layer,
display active capture status, support immediate pause and revocation, minimize
retention, document every data destination, and include denial and revocation
tests.
