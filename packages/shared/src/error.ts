import type { JsonValue } from "./json.js";

export interface SerializableError {
  readonly name: string;
  readonly message: string;
  readonly code?: string;
  readonly stack?: string;
  readonly details?: JsonValue;
}
