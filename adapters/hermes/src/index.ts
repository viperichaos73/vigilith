import { createMockOnlyAdapterManifest } from "@vigilith/actions";
import type {
  ActionInputSummary,
  AdapterCapabilityManifest,
  AdapterDryRunResult,
} from "@vigilith/actions";

export interface HermesTask {
  readonly actionId: string;
  readonly purpose: string;
  readonly inputSummary: ActionInputSummary;
}

export interface HermesDryRunResult extends AdapterDryRunResult {
  readonly externalTaskId?: never;
}

export interface HermesAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest;
  submit(task: HermesTask): Promise<HermesDryRunResult>;
  cancel(actionId: string): Promise<HermesDryRunResult>;
}

export const hermesCapabilityManifest: AdapterCapabilityManifest = {
  ...createMockOnlyAdapterManifest({
    adapterId: "hermes",
    supportedActionKinds: [
      "external_runtime.delegate",
      "external_runtime.cancel",
    ],
    riskFloor: "high",
  }),
};

export class MockHermesAdapter implements HermesAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest {
    return hermesCapabilityManifest;
  }

  async submit(task: HermesTask): Promise<HermesDryRunResult> {
    return dryRun(task.actionId, "Hermes task submission was not executed.");
  }

  async cancel(actionId: string): Promise<HermesDryRunResult> {
    return dryRun(actionId, "Hermes task cancellation was not executed.");
  }
}

function dryRun(actionId: string, summary: string): HermesDryRunResult {
  return {
    actionId,
    status: "dry_run",
    executed: false,
    summary,
  };
}
