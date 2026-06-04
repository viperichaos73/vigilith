export const CONTEXT_SENSITIVITY_LEVELS = [
  "public",
  "personal",
  "sensitive",
  "highly_sensitive",
] as const;

// Package-local alias kept until context can import the same sensitivity
// vocabulary from shared/permissions.
export type ContextSensitivity = (typeof CONTEXT_SENSITIVITY_LEVELS)[number];

export interface ContextItemMetadata {
  readonly kind: string;
  readonly observedAt: string;
  readonly sourceId: string;
  readonly permissionGrantId: string;
  readonly purpose: string;
  readonly sensitivity: ContextSensitivity;
  readonly relevance: number;
  readonly expiresAt: string;
}

/**
 * A minimized context item. Raw content and payload references are not part of
 * this contract.
 */
export interface ContextItem {
  readonly id: string;
  readonly summary: string;
  readonly metadata: ContextItemMetadata;
}

/**
 * A provider-neutral, read-only grant view used only to narrow context.
 *
 * The permissions package will eventually provide the authoritative grant
 * type and lifecycle.
 */
export interface ContextGrant {
  readonly permissionGrantId: string;
  readonly scope: readonly string[];
  readonly purpose: string;
  readonly maxSensitivity: ContextSensitivity;
  readonly expiresAt: string;
  readonly revokedAt?: string;
}

export interface ContextWindow {
  readonly startsAt: string;
  readonly endsAt: string;
  readonly maxItems: number;
  readonly maxSensitivity: ContextSensitivity;
  readonly grants: readonly ContextGrant[];
  readonly allowedKinds?: readonly string[];
}

export type ContextItemExplanationReason =
  | "included"
  | "purpose-mismatch"
  | "grant-not-found"
  | "grant-purpose-mismatch"
  | "grant-scope-mismatch"
  | "grant-revoked"
  | "grant-expired"
  | "grant-sensitivity-exceeded"
  | "window-sensitivity-exceeded"
  | "kind-not-allowed"
  | "outside-time-window"
  | "item-expired"
  | "max-items-exceeded";

export interface ContextItemExplanation {
  readonly itemId: string;
  readonly decision: "included" | "omitted";
  readonly reason: ContextItemExplanationReason;
  readonly detail: string;
}

export interface ContextSnapshotExplainability {
  readonly includedItemIds: readonly string[];
  readonly omittedItemIds: readonly string[];
  readonly itemExplanations: readonly ContextItemExplanation[];
}

export interface ContextSnapshot {
  readonly id: string;
  readonly createdAt: string;
  readonly purpose: string;
  readonly eventCandidateId: string;
  readonly window: ContextWindow;
  readonly items: readonly ContextItem[];
  readonly omittedItemCount: number;
  readonly explainability: ContextSnapshotExplainability;
}

export interface ContextAssemblyRequest {
  readonly snapshotId: string;
  readonly createdAt: string;
  readonly purpose: string;
  readonly eventCandidateId: string;
  readonly window: ContextWindow;
  readonly items: readonly ContextItem[];
}

export interface ContextEngine {
  assemble(request: ContextAssemblyRequest): Promise<ContextSnapshot>;
}

const sensitivityRank: Readonly<Record<ContextSensitivity, number>> = {
  public: 0,
  personal: 1,
  sensitive: 2,
  highly_sensitive: 3,
};

function explainEligibility(
  item: ContextItem,
  request: ContextAssemblyRequest,
): ContextItemExplanation {
  const { metadata } = item;
  const { window } = request;

  if (metadata.purpose !== request.purpose) {
    return omit(item.id, "purpose-mismatch", "Item purpose does not match.");
  }

  const grant = window.grants.find(
    (candidate) => candidate.permissionGrantId === metadata.permissionGrantId,
  );

  if (grant === undefined) {
    return omit(item.id, "grant-not-found", "No matching grant was supplied.");
  }

  if (grant.purpose !== request.purpose) {
    return omit(
      item.id,
      "grant-purpose-mismatch",
      "Grant purpose does not match.",
    );
  }

  if (!grant.scope.includes(metadata.kind)) {
    return omit(
      item.id,
      "grant-scope-mismatch",
      "Item kind is outside the grant scope.",
    );
  }

  if (grant.revokedAt !== undefined && grant.revokedAt <= request.createdAt) {
    return omit(item.id, "grant-revoked", "Grant has been revoked.");
  }

  if (grant.expiresAt <= request.createdAt) {
    return omit(item.id, "grant-expired", "Grant has expired.");
  }

  if (
    sensitivityRank[metadata.sensitivity] >
    sensitivityRank[grant.maxSensitivity]
  ) {
    return omit(
      item.id,
      "grant-sensitivity-exceeded",
      "Item sensitivity exceeds the grant limit.",
    );
  }

  if (
    sensitivityRank[metadata.sensitivity] >
    sensitivityRank[window.maxSensitivity]
  ) {
    return omit(
      item.id,
      "window-sensitivity-exceeded",
      "Item sensitivity exceeds the context window limit.",
    );
  }

  if (
    window.allowedKinds !== undefined &&
    !window.allowedKinds.includes(metadata.kind)
  ) {
    return omit(
      item.id,
      "kind-not-allowed",
      "Item kind is outside the context window.",
    );
  }

  if (
    metadata.observedAt < window.startsAt ||
    metadata.observedAt > window.endsAt
  ) {
    return omit(
      item.id,
      "outside-time-window",
      "Item timestamp is outside the context window.",
    );
  }

  if (metadata.expiresAt <= request.createdAt) {
    return omit(item.id, "item-expired", "Item has expired.");
  }

  return {
    itemId: item.id,
    decision: "included",
    reason: "included",
    detail: "Item matches purpose, grant, sensitivity, kind, and time bounds.",
  };
}

function omit(
  itemId: string,
  reason: Exclude<ContextItemExplanationReason, "included">,
  detail: string,
): ContextItemExplanation {
  return { itemId, decision: "omitted", reason, detail };
}

function normalizeLimit(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

function cloneWindow(window: ContextWindow): ContextWindow {
  return {
    startsAt: window.startsAt,
    endsAt: window.endsAt,
    maxItems: window.maxItems,
    maxSensitivity: window.maxSensitivity,
    grants: window.grants.map((grant) => ({
      permissionGrantId: grant.permissionGrantId,
      scope: [...grant.scope],
      purpose: grant.purpose,
      maxSensitivity: grant.maxSensitivity,
      expiresAt: grant.expiresAt,
      ...(grant.revokedAt === undefined ? {} : { revokedAt: grant.revokedAt }),
    })),
    ...(window.allowedKinds === undefined
      ? {}
      : { allowedKinds: [...window.allowedKinds] }),
  };
}

function cloneContextItem(item: ContextItem): ContextItem {
  return {
    id: item.id,
    summary: item.summary,
    metadata: cloneContextItemMetadata(item.metadata),
  };
}

function cloneContextItemMetadata(
  metadata: ContextItemMetadata,
): ContextItemMetadata {
  return {
    kind: metadata.kind,
    observedAt: metadata.observedAt,
    sourceId: metadata.sourceId,
    permissionGrantId: metadata.permissionGrantId,
    purpose: metadata.purpose,
    sensitivity: metadata.sensitivity,
    relevance: metadata.relevance,
    expiresAt: metadata.expiresAt,
  };
}

/**
 * Builds an inspectable, purpose-limited snapshot from caller-supplied items.
 *
 * The assembler does not collect, persist, or remotely transmit context.
 */
export class ContextAssembler implements ContextEngine {
  assemble(request: ContextAssemblyRequest): Promise<ContextSnapshot> {
    const explanations = request.items.map((item) =>
      explainEligibility(item, request),
    );
    const eligibleItems = request.items
      .filter(
        (item) =>
          explanations.find((explanation) => explanation.itemId === item.id)
            ?.decision === "included",
      )
      .sort(
        (left, right) =>
          right.metadata.relevance - left.metadata.relevance ||
          right.metadata.observedAt.localeCompare(left.metadata.observedAt) ||
          left.id.localeCompare(right.id),
      );
    const maxItems = normalizeLimit(request.window.maxItems);
    const items = eligibleItems.slice(0, maxItems).map(cloneContextItem);
    const includedIds = new Set(items.map((item) => item.id));
    const finalExplanations = explanations.map((explanation) =>
      explanation.decision === "included" && !includedIds.has(explanation.itemId)
        ? omit(
            explanation.itemId,
            "max-items-exceeded",
            "Item was eligible but exceeded the context window item limit.",
          )
        : explanation,
    );

    return Promise.resolve({
      id: request.snapshotId,
      createdAt: request.createdAt,
      purpose: request.purpose,
      eventCandidateId: request.eventCandidateId,
      window: cloneWindow(request.window),
      items,
      omittedItemCount: request.items.length - items.length,
      explainability: {
        includedItemIds: items.map((item) => item.id),
        omittedItemIds: finalExplanations
          .filter((explanation) => explanation.decision === "omitted")
          .map((explanation) => explanation.itemId),
        itemExplanations: finalExplanations,
      },
    });
  }
}

export interface SyntheticObservation {
  readonly id: string;
  readonly kind: string;
  readonly summary: string;
  readonly metadata: {
    readonly observedAt: string;
    readonly sourceId: string;
    readonly permissionGrantId: string;
    readonly purpose: string;
    readonly sensitivity: ContextSensitivity;
    readonly expiresAt: string;
  };
}

export interface SyntheticEventCandidate {
  readonly id: string;
  readonly purpose: string;
  readonly relatedObservationIds: readonly string[];
}

export interface SyntheticPerceptionStage<
  TObservation extends SyntheticObservation,
  TContract,
> {
  observe(contract: TContract): AsyncIterable<TObservation>;
}

export interface SyntheticEventStage<
  TObservation extends SyntheticObservation,
  TEventCandidate extends SyntheticEventCandidate,
  TInterruptionSuggestion,
> {
  detect(
    observation: TObservation,
  ): Promise<{ readonly candidates: readonly TEventCandidate[] }>;
  shouldInterrupt(
    candidate: TEventCandidate,
  ): Promise<TInterruptionSuggestion>;
}

export interface SyntheticFixtureFlowRequest<
  TObservation extends SyntheticObservation,
  TContract,
  TEventCandidate extends SyntheticEventCandidate,
  TInterruptionSuggestion,
> {
  readonly perception: SyntheticPerceptionStage<TObservation, TContract>;
  readonly perceptionContract: TContract;
  readonly eventDetector: SyntheticEventStage<
    TObservation,
    TEventCandidate,
    TInterruptionSuggestion
  >;
  readonly contextEngine: ContextEngine;
  readonly eventCandidateId: string;
  readonly snapshotId: string;
  readonly createdAt: string;
  readonly purpose: string;
  readonly window: ContextWindow;
  readonly relevanceByObservationId?: Readonly<Record<string, number>>;
}

export interface SyntheticFixtureFlowResult<
  TObservation extends SyntheticObservation,
  TEventCandidate extends SyntheticEventCandidate,
  TInterruptionSuggestion,
> {
  readonly observations: readonly TObservation[];
  readonly eventCandidates: readonly TEventCandidate[];
  readonly interruptionSuggestions: readonly TInterruptionSuggestion[];
  readonly snapshot: ContextSnapshot;
}

/**
 * Composes injected fixture stages into an observation-to-context slice.
 *
 * This helper never creates observations, reads sensors, persists context, or
 * executes suggestions. It is intended for synthetic fixtures and integration
 * tests until a separately authorized application composition layer exists.
 */
export async function runSyntheticFixtureFlow<
  TObservation extends SyntheticObservation,
  TContract,
  TEventCandidate extends SyntheticEventCandidate,
  TInterruptionSuggestion,
>(
  request: SyntheticFixtureFlowRequest<
    TObservation,
    TContract,
    TEventCandidate,
    TInterruptionSuggestion
  >,
): Promise<
  SyntheticFixtureFlowResult<
    TObservation,
    TEventCandidate,
    TInterruptionSuggestion
  >
> {
  const observations: TObservation[] = [];
  const eventCandidates: TEventCandidate[] = [];

  for await (const observation of request.perception.observe(
    request.perceptionContract,
  )) {
    observations.push(observation);
    eventCandidates.push(
      ...(await request.eventDetector.detect(observation)).candidates,
    );
  }

  const selectedCandidate = eventCandidates.find(
    (candidate) => candidate.id === request.eventCandidateId,
  );

  if (selectedCandidate === undefined) {
    throw new Error("Synthetic fixture event candidate was not produced.");
  }

  if (selectedCandidate.purpose !== request.purpose) {
    throw new Error("Synthetic fixture event candidate purpose does not match.");
  }

  const interruptionSuggestions = await Promise.all(
    eventCandidates.map((candidate) =>
      request.eventDetector.shouldInterrupt(candidate),
    ),
  );
  const relatedIds = new Set(selectedCandidate.relatedObservationIds);
  const items = observations
    .filter((observation) => relatedIds.has(observation.id))
    .map(
      (observation): ContextItem => ({
        id: observation.id,
        summary: observation.summary,
        metadata: {
          kind: observation.kind,
          observedAt: observation.metadata.observedAt,
          sourceId: observation.metadata.sourceId,
          permissionGrantId: observation.metadata.permissionGrantId,
          purpose: observation.metadata.purpose,
          sensitivity: observation.metadata.sensitivity,
          expiresAt: observation.metadata.expiresAt,
          relevance: request.relevanceByObservationId?.[observation.id] ?? 1,
        },
      }),
    );
  const snapshot = await request.contextEngine.assemble({
    snapshotId: request.snapshotId,
    createdAt: request.createdAt,
    purpose: request.purpose,
    eventCandidateId: selectedCandidate.id,
    window: request.window,
    items,
  });

  return {
    observations,
    eventCandidates,
    interruptionSuggestions,
    snapshot,
  };
}
