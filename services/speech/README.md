# @vigilith/service-speech

Provider-neutral contract for deriving speech text from an explicitly
authorized audio reference.

`MockSpeechService` only returns caller-supplied fixtures matching the request's
permission grant. It does not open a microphone, read an audio file, retain a
recording, or invoke a local or remote model.

No real microphone or audio collection is implemented.

A future real implementation must first pass through the permission layer,
display active recording status, support immediate pause and revocation, and
document processing location, retention, and destinations. It must include
denial and revocation tests.
