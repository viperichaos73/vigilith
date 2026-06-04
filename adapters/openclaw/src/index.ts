import { createMockOnlyAdapterManifest } from "@vigilith/actions";
import type {
  ActionInputSummary,
  AdapterCapabilityManifest,
  AdapterDryRunResult,
} from "@vigilith/actions";

export interface OpenClawTask {
  readonly actionId: string;
  readonly purpose: string;
  readonly inputSummary: ActionInputSummary;
}

export interface OpenClawDryRunResult extends AdapterDryRunResult {
  readonly externalTaskId?: never;
}

export interface OpenClawAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest;
  submit(task: OpenClawTask): Promise<OpenClawDryRunResult>;
  cancel(actionId: string): Promise<OpenClawDryRunResult>;
}

export const openClawCapabilityManifest: AdapterCapabilityManifest = {
  ...createMockOnlyAdapterManifest({
    adapterId: "openclaw",
    supportedActionKinds: [
      "external_runtime.delegate",
      "external_runtime.cancel",
    ],
    riskFloor: "high",
  }),
};

export class MockOpenClawAdapter implements OpenClawAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest {
    return openClawCapabilityManifest;
  }

  async submit(task: OpenClawTask): Promise<OpenClawDryRunResult> {
    return dryRun(task.actionId, "OpenClaw task submission was not executed.");
  }

  async cancel(actionId: string): Promise<OpenClawDryRunResult> {
    return dryRun(actionId, "OpenClaw task cancellation was not executed.");
  }
}

function dryRun(actionId: string, summary: string): OpenClawDryRunResult {
  return {
    actionId,
    status: "dry_run",
    executed: false,
    summary,
  };
}
