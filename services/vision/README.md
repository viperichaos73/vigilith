# @vigilith/service-vision

Provider-neutral contract for analyzing an explicitly authorized image
reference.

`MockVisionService` only returns caller-supplied fixtures matching the request's
permission grant. It does not open a camera, read an image, capture a screen, or
invoke a local or remote model.

No real camera, image, or video collection is implemented.

A future real implementation must first pass through the permission layer,
declare where processing occurs, minimize derived data, and apply destination
and retention policy. It must also expose visible status and revocation
controls and include denial and revocation tests.
