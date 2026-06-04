export interface AuthorizedAction {
  requestId: string;
  type: string;
  input: unknown;
  authorization: {
    outcome: "allow";
    evaluatedAt: string;
    constraints: string[];
  };
}

export interface ActionResult {
  requestId: string;
  status: "completed" | "failed" | "cancelled";
  completedAt: string;
  summary: string;
}

export interface ActionExecutor {
  readonly actionTypes: readonly string[];
  execute(action: AuthorizedAction): Promise<ActionResult>;
}

export interface ActionRouter {
  route(action: AuthorizedAction): Promise<ActionResult>;
}
