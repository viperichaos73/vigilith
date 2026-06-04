export interface NodeRedFlowReference {
  readonly id: string;
  readonly label?: string;
}

export interface NodeRedInvocation {
  readonly flowId: string;
  readonly payload: unknown;
  readonly authorizationId: string;
}

export interface NodeRedAdapter {
  listFlows(): Promise<readonly NodeRedFlowReference[]>;
  invoke(input: NodeRedInvocation): Promise<unknown>;
}
