import { createMockOnlyAdapterManifest } from "@vigilith/actions";
import type { AdapterCapabilityManifest } from "@vigilith/actions";

export interface ScreenpipeObservation {
  readonly id: string;
  readonly observedAt: string;
  readonly kind: "screen" | "audio";
  readonly summary: string;
}

export interface ScreenpipeAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest;
  query(since: string): Promise<readonly ScreenpipeObservation[]>;
}

export const screenpipeCapabilityManifest: AdapterCapabilityManifest = {
  ...createMockOnlyAdapterManifest({
    adapterId: "screenpipe",
    supportedActionKinds: ["sensitive_observation.query"],
    riskFloor: "high",
  }),
};

export class MockScreenpipeAdapter implements ScreenpipeAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest {
    return screenpipeCapabilityManifest;
  }

  async query(_since: string): Promise<readonly ScreenpipeObservation[]> {
    return [];
  }
}
