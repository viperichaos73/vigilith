export interface SyntheticObservation {
  readonly source: "synthetic_fixture";
  readonly observedAt: string;
  readonly label: string;
  readonly containsSensitiveData: false;
}

export interface MockContextSummary {
  readonly assembledAt: string;
  readonly sourceCount: number;
  readonly labels: readonly string[];
  readonly retention: "process_memory_only";
  readonly transmitted: false;
}

export function assembleMockContext(
  observations: readonly SyntheticObservation[],
  assembledAt: string,
): MockContextSummary {
  return {
    assembledAt,
    sourceCount: observations.length,
    labels: observations.map((observation) => observation.label),
    retention: "process_memory_only",
    transmitted: false,
  };
}

export const mockContextFlowExample = assembleMockContext(
  [
    {
      source: "synthetic_fixture",
      observedAt: "2026-06-04T00:00:00.000Z",
      label: "Example focus session",
      containsSensitiveData: false,
    },
  ],
  "2026-06-04T00:00:01.000Z",
);
