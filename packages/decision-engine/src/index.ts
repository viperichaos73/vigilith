export type InterventionMode = "stay-quiet" | "suggest" | "propose-action";

export interface Decision {
  id: string;
  createdAt: string;
  mode: InterventionMode;
  confidence: number;
  rationale: string;
  proposedAction?: {
    type: string;
    input: unknown;
  };
}

export interface DecisionEngine<TContext = unknown> {
  decide(context: TContext): Promise<Decision>;
}
