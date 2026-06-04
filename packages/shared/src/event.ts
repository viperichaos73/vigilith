import type { Timestamp, VigilithId } from "./brand.js";
import type { JsonValue } from "./json.js";

export interface AgentEvent<
  TType extends string = string,
  TPayload extends JsonValue = JsonValue,
> {
  readonly id: VigilithId;
  readonly type: TType;
  readonly occurredAt: Timestamp;
  readonly payload: TPayload;
}
