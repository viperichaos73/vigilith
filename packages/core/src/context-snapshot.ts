import type {
  Identifier,
  IsoTimestamp,
  Provenance,
  Sensitivity,
} from "./primitives.js";

export interface ContextSnapshot<TContext = unknown> {
  readonly id: Identifier;
  readonly createdAt: IsoTimestamp;
  readonly purpose: string;
  readonly sensitivity: Sensitivity;
  readonly provenance: readonly Provenance[];
  readonly expiresAt?: IsoTimestamp;
  readonly context: TContext;
}
