export type EventImportance = "low" | "medium" | "high" | "critical";

export interface EventCandidate {
  readonly id: string;
  readonly type: string;
  readonly detectedAt: string;
  readonly purpose: string;
  readonly confidence: number;
  readonly importance: EventImportance;
  readonly summary: string;
  readonly relatedObservationIds: readonly string[];
  readonly permissionGrantIds: readonly string[];
}

export type EventDetectionExplanationReason =
  | "mock-candidate-emitted"
  | "mock-batch-empty";

export interface EventDetectionExplanation {
  readonly candidateId?: string;
  readonly decision: "emitted" | "skipped";
  readonly reason: EventDetectionExplanationReason;
  readonly detail: string;
}

export interface EventDetectionResult {
  readonly detectorId: string;
  readonly observationId?: string;
  readonly candidates: readonly EventCandidate[];
  readonly explanations: readonly EventDetectionExplanation[];
}

export interface ShouldInterruptDecision {
  readonly candidateId: string;
  readonly shouldInterrupt: boolean;
  readonly importance: EventImportance;
  readonly reason: string;
  readonly explanation: string;
}

export interface EventDetector<TObservation = unknown> {
  readonly id: string;
  detect(observation: TObservation): Promise<EventDetectionResult>;
  shouldInterrupt(candidate: EventCandidate): Promise<ShouldInterruptDecision>;
}

const importanceRank: Readonly<Record<EventImportance, number>> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

/**
 * A deterministic detector that returns caller-supplied candidate batches.
 *
 * The interrupt result is only a preliminary signal for downstream decision
 * logic. It never authorizes or executes an action.
 */
export class MockEventDetector<TObservation = unknown>
  implements EventDetector<TObservation>
{
  readonly id: string;
  readonly #candidateBatches: EventCandidate[][];
  readonly #interruptThreshold: EventImportance;

  constructor(
    id: string,
    candidateBatches: readonly (readonly EventCandidate[])[] = [],
    interruptThreshold: EventImportance = "high",
  ) {
    this.id = id;
    this.#candidateBatches = candidateBatches.map((batch) => [...batch]);
    this.#interruptThreshold = interruptThreshold;
  }

  enqueue(candidates: readonly EventCandidate[]): void {
    this.#candidateBatches.push([...candidates]);
  }

  detect(observation: TObservation): Promise<EventDetectionResult> {
    const candidates = this.#candidateBatches.shift() ?? [];
    const observationId = getObservationId(observation);

    return Promise.resolve({
      detectorId: this.id,
      ...(observationId === undefined ? {} : { observationId }),
      candidates: candidates.map(cloneEventCandidate),
      explanations:
        candidates.length === 0
          ? [
              {
                decision: "skipped",
                reason: "mock-batch-empty",
                detail:
                  "No mock candidate batch was queued for this observation.",
              },
            ]
          : candidates.map((candidate) => ({
              candidateId: candidate.id,
              decision: "emitted",
              reason: "mock-candidate-emitted",
              detail:
                "Mock candidate was emitted from a caller-supplied fixture batch.",
            })),
    });
  }

  shouldInterrupt(
    candidate: EventCandidate,
  ): Promise<ShouldInterruptDecision> {
    const shouldInterrupt =
      importanceRank[candidate.importance] >=
      importanceRank[this.#interruptThreshold];

    return Promise.resolve({
      candidateId: candidate.id,
      shouldInterrupt,
      importance: candidate.importance,
      reason: shouldInterrupt
        ? `Candidate meets the mock ${this.#interruptThreshold} interrupt threshold.`
        : `Candidate is below the mock ${this.#interruptThreshold} interrupt threshold.`,
      explanation: shouldInterrupt
        ? `The candidate importance '${candidate.importance}' ranks at or above the mock '${this.#interruptThreshold}' threshold; this is only an interrupt suggestion and does not authorize action.`
        : `The candidate importance '${candidate.importance}' ranks below the mock '${this.#interruptThreshold}' threshold, so the detector suggests staying quiet.`,
    });
  }
}

function cloneEventCandidate(candidate: EventCandidate): EventCandidate {
  return {
    id: candidate.id,
    type: candidate.type,
    detectedAt: candidate.detectedAt,
    purpose: candidate.purpose,
    confidence: candidate.confidence,
    importance: candidate.importance,
    summary: candidate.summary,
    relatedObservationIds: [...candidate.relatedObservationIds],
    permissionGrantIds: [...candidate.permissionGrantIds],
  };
}

function getObservationId(observation: unknown): string | undefined {
  return typeof observation === "object" &&
    observation !== null &&
    "id" in observation &&
    typeof observation.id === "string"
    ? observation.id
    : undefined;
}

export type DetectedEvent = EventCandidate;
