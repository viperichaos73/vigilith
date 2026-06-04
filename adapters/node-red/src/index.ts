import { createMockOnlyAdapterManifest } from "@vigilith/actions";
import type {
  ActionInputSummary,
  AdapterCapabilityManifest,
  AdapterDryRunResult,
} from "@vigilith/actions";

export interface NodeRedFlowReference {
  readonly id: string;
  readonly label?: string;
}

export interface NodeRedInvocation {
  readonly actionId: string;
  readonly flowId: string;
  readonly purpose: string;
  readonly inputSummary: ActionInputSummary;
}

export interface NodeRedDryRunResult extends AdapterDryRunResult {
  readonly flowId: string;
}

export interface NodeRedAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest;
  listFlows(): Promise<readonly NodeRedFlowReference[]>;
  invoke(input: NodeRedInvocation): Promise<NodeRedDryRunResult>;
}

export const nodeRedCapabilityManifest: AdapterCapabilityManifest = {
  ...createMockOnlyAdapterManifest({
    adapterId: "node-red",
    supportedActionKinds: ["external_flow.invoke"],
    riskFloor: "high",
  }),
};

export class MockNodeRedAdapter implements NodeRedAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest {
    return nodeRedCapabilityManifest;
  }

  async listFlows(): Promise<readonly NodeRedFlowReference[]> {
    return [];
  }

  async invoke(input: NodeRedInvocation): Promise<NodeRedDryRunResult> {
    return {
      actionId: input.actionId,
      flowId: input.flowId,
      status: "dry_run",
      executed: false,
      summary: "Node-RED flow invocation was not executed.",
    };
  }
}
