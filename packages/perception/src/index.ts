export const OBSERVATION_KINDS = [
  "screen",
  "vision",
  "speech",
  "application",
  "message",
  "device",
  "token-balance",
] as const;

export type ObservationKind = (typeof OBSERVATION_KINDS)[number];

export const OBSERVATION_SENSITIVITY_LEVELS = [
  "public",
  "personal",
  "sensitive",
  "highly_sensitive",
] as const;

// Package-local alias kept until perception can import the same sensitivity
// vocabulary from shared/permissions.
export type ObservationSensitivity =
  (typeof OBSERVATION_SENSITIVITY_LEVELS)[number];

export interface PerceptionSource {
  readonly id: string;
  readonly kind: ObservationKind;
  readonly description: string;
}

export interface ObservationMetadata {
  readonly observedAt: string;
  readonly sourceId: string;
  readonly permissionGrantId: string;
  readonly purpose: string;
  readonly sensitivity: ObservationSensitivity;
  readonly expiresAt: string;
}

export interface Observation {
  readonly id: string;
  readonly kind: ObservationKind;
  readonly summary: string;
  readonly metadata: ObservationMetadata;
  readonly payloadRef?: string;
}

/**
 * A provider-neutral, read-only view of a permission grant.
 *
 * The permissions package will eventually provide the authoritative grant
 * type and lifecycle. Perception only consumes the minimum fields it needs to
 * narrow fixture observations.
 */
export interface ObservationGrant {
  readonly permissionGrantId: string;
  readonly scope: readonly ObservationKind[];
  readonly purpose: string;
  readonly maxSensitivity: ObservationSensitivity;
  readonly expiresAt: string;
  readonly revokedAt?: string;
}

export interface BoundedObservationContract {
  readonly purpose: string;
  readonly evaluatedAt: string;
  readonly grants: readonly ObservationGrant[];
  readonly allowedKinds: readonly ObservationKind[];
  readonly maxSensitivity: ObservationSensitivity;
  readonly maxObservations: number;
  readonly maxSummaryLength: number;
  readonly allowPayloadReferences?: boolean;
}

export interface PerceptionProvider {
  readonly source: PerceptionSource;
  observe(contract: BoundedObservationContract): AsyncIterable<Observation>;
}

const sensitivityRank: Readonly<Record<ObservationSensitivity, number>> = {
  public: 0,
  personal: 1,
  sensitive: 2,
  highly_sensitive: 3,
};

function isAllowed(
  observation: Observation,
  source: PerceptionSource,
  contract: BoundedObservationContract,
): boolean {
  const grant = contract.grants.find(
    (candidate) =>
      candidate.permissionGrantId === observation.metadata.permissionGrantId,
  );

  return (
    grant !== undefined &&
    observation.metadata.sourceId === source.id &&
    observation.kind === source.kind &&
    observation.metadata.purpose === contract.purpose &&
    grant.purpose === contract.purpose &&
    grant.scope.includes(observation.kind) &&
    (grant.revokedAt === undefined || grant.revokedAt > contract.evaluatedAt) &&
    grant.expiresAt > contract.evaluatedAt &&
    observation.metadata.expiresAt > contract.evaluatedAt &&
    contract.allowedKinds.includes(observation.kind) &&
    sensitivityRank[observation.metadata.sensitivity] <=
      sensitivityRank[grant.maxSensitivity] &&
    sensitivityRank[observation.metadata.sensitivity] <=
      sensitivityRank[contract.maxSensitivity]
  );
}

function normalizeLimit(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

function boundObservation(
  observation: Observation,
  contract: BoundedObservationContract,
): Observation {
  const summary = observation.summary.slice(
    0,
    normalizeLimit(contract.maxSummaryLength),
  );
  const bounded: Observation = {
    id: observation.id,
    kind: observation.kind,
    summary,
    metadata: cloneObservationMetadata(observation.metadata),
  };

  if (
    contract.allowPayloadReferences === true &&
    observation.payloadRef !== undefined
  ) {
    return { ...bounded, payloadRef: observation.payloadRef };
  }

  return bounded;
}

function cloneObservationMetadata(
  metadata: ObservationMetadata,
): ObservationMetadata {
  return {
    observedAt: metadata.observedAt,
    sourceId: metadata.sourceId,
    permissionGrantId: metadata.permissionGrantId,
    purpose: metadata.purpose,
    sensitivity: metadata.sensitivity,
    expiresAt: metadata.expiresAt,
  };
}

/**
 * A deterministic provider for tests and local composition.
 *
 * It only emits observations supplied by the caller and never accesses a real
 * sensor, application, account, or device.
 */
export class MockPerceptionProvider implements PerceptionProvider {
  readonly source: PerceptionSource;
  readonly #observations: Observation[];

  constructor(
    source: PerceptionSource,
    observations: readonly Observation[] = [],
  ) {
    this.source = source;
    this.#observations = [...observations];
  }

  enqueue(observation: Observation): void {
    this.#observations.push(observation);
  }

  async *observe(
    contract: BoundedObservationContract,
  ): AsyncIterable<Observation> {
    const limit = normalizeLimit(contract.maxObservations);
    let emitted = 0;

    for (const observation of this.#observations) {
      if (emitted >= limit) {
        return;
      }

      if (!isAllowed(observation, this.source, contract)) {
        continue;
      }

      emitted += 1;
      yield boundObservation(observation, contract);
    }
  }
}

export type SignalKind = ObservationKind;
export type PerceptionSignal = Observation;
