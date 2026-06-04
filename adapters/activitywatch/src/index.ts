import { createMockOnlyAdapterManifest } from "@vigilith/actions";
import type { AdapterCapabilityManifest } from "@vigilith/actions";

export interface ActivityWatchEvent {
  readonly id: string;
  readonly startedAt: string;
  readonly durationSeconds: number;
  readonly category: string;
  readonly summary: string;
}

export interface ActivityWatchAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest;
  queryEvents(since: string): Promise<readonly ActivityWatchEvent[]>;
}

export const activityWatchCapabilityManifest: AdapterCapabilityManifest = {
  ...createMockOnlyAdapterManifest({
    adapterId: "activitywatch",
    supportedActionKinds: ["activity_metadata.query"],
    riskFloor: "medium",
  }),
};

export class MockActivityWatchAdapter implements ActivityWatchAdapter {
  getCapabilityManifest(): AdapterCapabilityManifest {
    return activityWatchCapabilityManifest;
  }

  async queryEvents(_since: string): Promise<readonly ActivityWatchEvent[]> {
    return [];
  }
}
