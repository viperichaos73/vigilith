export type SignalKind =
  | "screen"
  | "audio"
  | "video"
  | "application"
  | "message"
  | "device"
  | "token-balance";

export interface PerceptionSignal {
  id: string;
  kind: SignalKind;
  observedAt: string;
  summary: string;
  sensitivity: "public" | "personal" | "sensitive" | "highly-sensitive";
  payloadRef?: string;
}

export interface PerceptionSource {
  readonly id: string;
  observe(): AsyncIterable<PerceptionSignal>;
}
