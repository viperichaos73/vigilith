import { Err, Ok } from "../src/index.js";
import type {
  AgentEvent,
  Brand,
  JsonValue,
  Result,
  RiskLevel,
  SerializableError,
  Timestamp,
  VigilithId,
} from "../src/index.js";

const timestamp = "2026-06-04T00:00:00.000Z" as Timestamp;
const eventId = "event-1" as VigilithId;

const okResult: Result<number, string> = Ok(42);
const errResult: Result<number, string> = Err("failed");

const event: AgentEvent<"agent.started", { readonly source: string }> = {
  id: eventId,
  type: "agent.started",
  occurredAt: timestamp,
  payload: { source: "local" },
};

const error: SerializableError = {
  name: "ExampleError",
  message: "An example failure",
  code: "example",
  details: { retryable: false },
};

const json: JsonValue = {
  event: {
    id: event.id,
    type: event.type,
  },
  values: [null, true, 1, "text"],
};

const risk: RiskLevel = "critical";
const customId = "custom-1" as Brand<string, "CustomId">;

// @ts-expect-error Unbranded strings must not be accepted as Vigilith IDs.
const invalidId: VigilithId = "event-2";

// @ts-expect-error Undefined is not a JSON value.
const invalidJson: JsonValue = undefined;

// @ts-expect-error Risk levels are a closed set.
const invalidRisk: RiskLevel = "unknown";

void [
  okResult,
  errResult,
  error,
  json,
  risk,
  customId,
  invalidId,
  invalidJson,
  invalidRisk,
];
