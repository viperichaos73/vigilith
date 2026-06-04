import { createMockOnlyAdapterManifest } from "@vigilith/actions";
import type {
  ActionInputSummary,
  AdapterCapabilityManifest,
  AdapterDryRunResult,
} from "@vigilith/actions";

export interface OpenInterpreterRequest {
  readonly actionId: string;
  readonly purpose: string;
  readonly inputSummary: ActionInputSummary;
}

export interface OpenInterpreterResponse extends AdapterDryRunResult {}

export interface OpenInterpreterExternalAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest;
  run(request: OpenInterpreterRequest): Promise<OpenInterpreterResponse>;
  cancel(actionId: string): Promise<OpenInterpreterResponse>;
}

export const openInterpreterCapabilityManifest: AdapterCapabilityManifest = {
  ...createMockOnlyAdapterManifest({
    adapterId: "open-interpreter",
    supportedActionKinds: [
      "external_runtime.execute",
      "external_runtime.cancel",
    ],
    riskFloor: "critical",
  }),
};

export class MockOpenInterpreterExternalAdapter
  implements OpenInterpreterExternalAdapter
{
  getCapabilityManifest(): AdapterCapabilityManifest {
    return openInterpreterCapabilityManifest;
  }

  async run(request: OpenInterpreterRequest): Promise<OpenInterpreterResponse> {
    return {
      actionId: request.actionId,
      status: "dry_run",
      executed: false,
      summary: "Open Interpreter request was not executed.",
    };
  }

  async cancel(actionId: string): Promise<OpenInterpreterResponse> {
    return {
      actionId,
      status: "dry_run",
      executed: false,
      summary: "Open Interpreter cancellation was not executed.",
    };
  }
}
