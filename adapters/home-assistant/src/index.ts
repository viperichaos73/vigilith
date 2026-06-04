import { createMockOnlyAdapterManifest } from "@vigilith/actions";
import type {
  ActionInputSummary,
  AdapterCapabilityManifest,
  AdapterDryRunResult,
} from "@vigilith/actions";

export interface HomeAssistantEntityState {
  readonly entityId: string;
  readonly state: string;
  readonly observedAt: string;
  readonly source: "mock";
}

export interface HomeAssistantServiceCall {
  readonly actionId: string;
  readonly domain: string;
  readonly service: string;
  readonly purpose: string;
  readonly inputSummary: ActionInputSummary;
}

export interface HomeAssistantDryRunResult extends AdapterDryRunResult {
  readonly domain: string;
  readonly service: string;
}

export interface HomeAssistantAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest;
  getState(entityId: string): Promise<HomeAssistantEntityState>;
  callService(
    call: HomeAssistantServiceCall,
  ): Promise<HomeAssistantDryRunResult>;
}

export const homeAssistantCapabilityManifest: AdapterCapabilityManifest = {
  ...createMockOnlyAdapterManifest({
    adapterId: "home-assistant",
    supportedActionKinds: ["device.state.query", "device.service.propose"],
    riskFloor: "high",
  }),
};

export class MockHomeAssistantAdapter implements HomeAssistantAdapter {
  private readonly now: () => string;

  constructor(now: () => string = () => new Date().toISOString()) {
    this.now = now;
  }

  getCapabilityManifest(): AdapterCapabilityManifest {
    return homeAssistantCapabilityManifest;
  }

  async getState(entityId: string): Promise<HomeAssistantEntityState> {
    return {
      entityId,
      state: "mock-unavailable",
      observedAt: this.now(),
      source: "mock",
    };
  }

  async callService(
    call: HomeAssistantServiceCall,
  ): Promise<HomeAssistantDryRunResult> {
    return {
      actionId: call.actionId,
      domain: call.domain,
      service: call.service,
      status: "dry_run",
      executed: false,
      summary: "Home Assistant service call was not executed.",
    };
  }
}
