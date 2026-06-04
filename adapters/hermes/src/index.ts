export interface HermesTask {
  id: string;
  objective: string;
  constraints: string[];
  contextRefs: string[];
}

export interface HermesAdapter {
  submit(task: HermesTask): Promise<{ externalTaskId: string }>;
  cancel(externalTaskId: string): Promise<void>;
}
