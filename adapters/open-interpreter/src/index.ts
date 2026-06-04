export interface OpenInterpreterRequest {
  readonly id: string;
  readonly objective: string;
  readonly constraints: readonly string[];
  readonly authorizationId: string;
}

export interface OpenInterpreterResponse {
  readonly requestId: string;
  readonly status: "completed" | "failed" | "cancelled";
  readonly summary: string;
}

export interface OpenInterpreterExternalAdapter {
  run(request: OpenInterpreterRequest): Promise<OpenInterpreterResponse>;
  cancel(requestId: string): Promise<void>;
}
