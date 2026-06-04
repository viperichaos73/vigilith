# @vigilith/perception

Normalizes user-authorized raw observations into bounded, typed signals.

## Responsibilities

- Convert service- and adapter-specific observations into common signals.
- Attach time, sensitivity, and source metadata.
- Minimize data before it enters downstream reasoning.

It does not decide whether an observation matters, persist observations, or
take action. Real capture implementations belong in `services/`.
