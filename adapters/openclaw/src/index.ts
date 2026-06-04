export interface OpenClawTask {
  id: string;
  objective: string;
  constraints: string[];
  contextRefs: string[];
}

export interface OpenClawAdapter {
  submit(task: OpenClawTask): Promise<{ externalTaskId: string }>;
  cancel(externalTaskId: string): Promise<void>;
}
