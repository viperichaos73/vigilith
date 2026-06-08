export type MemoryScope =
  | "session"
  | "user_preferences"
  | `project:${string}`;

export type MemorySensitivity =
  | "public"
  | "personal"
  | "sensitive"
  | "highly_sensitive";

export type RetentionPolicy = "do_not_store" | "session" | "expires_at";

export type MemoryContentClassification =
  | "derived_summary"
  | "user_preference"
  | "redacted_fact"
  | "raw_screen"
  | "raw_message"
  | "raw_audio"
  | "raw_video"
  | "credential"
  | "token"
  | "full_prompt";

export type RedactedDataCategory =
  | "screen_content"
  | "message_content"
  | "audio_content"
  | "video_content"
  | "credential"
  | "token"
  | "full_prompt"
  | "personal_identifier";

export interface RedactionMetadata {
  readonly status: "not_required" | "redacted";
  readonly removedCategories: readonly RedactedDataCategory[];
  readonly redactedAt?: string;
}

export interface MemoryAuditMetadata {
  readonly createdBy: "user" | "system_derived" | "mock";
  readonly recordedAt: string;
  readonly consentReference: string;
  readonly sourceReferences?: readonly string[];
}

export interface MemoryEntry<TContent = unknown> {
  readonly id: string;
  readonly scope: MemoryScope;
  readonly purpose: string;
  readonly createdAt: string;
  readonly expiresAt?: string;
  readonly sensitivity: MemorySensitivity;
  readonly retention: RetentionPolicy;
  readonly contentClassification: MemoryContentClassification;
  readonly redaction: RedactionMetadata;
  readonly audit: MemoryAuditMetadata;
  readonly content: TContent;
}

export interface MemoryQuery {
  readonly scope: MemoryScope;
  readonly purpose: string;
  readonly limit: number;
}

export interface MemoryStore {
  remember(entry: MemoryEntry): Promise<void>;
  recall(query: MemoryQuery): Promise<readonly MemoryEntry[]>;
  forget(id: string): Promise<void>;
  forgetScope(scope: MemoryScope, purpose?: string): Promise<void>;
  forgetConsentReference(consentReference: string): Promise<void>;
  clearExpired(): Promise<void>;
  clearSession(): Promise<void>;
}

export type PersistentMemoryDataBoundary =
  | "local_ephemeral"
  | "local_persistent"
  | "external";

export type PersistentMemoryKeyState =
  | "missing"
  | "locked"
  | "available"
  | "rotation_required";

export type PersistentMemoryRuntimeState =
  | "active"
  | "paused"
  | "locked";

export type PersistentMemoryGrantState =
  | "granted"
  | "denied"
  | "revoked"
  | "expired";

export type PersistentMemoryPolicyOutcome =
  | "blocked"
  | "requires_confirmation"
  | "allowed";

export type PersistentMemoryCleanupState =
  | "not_required"
  | "required"
  | "completed"
  | "failed";

export type PersistentMemoryCleanupTarget =
  | "primary_store"
  | "index"
  | "embedding"
  | "cache"
  | "export"
  | "backup";

export interface PersistentMemoryEncryptionBoundary {
  readonly required: true;
  readonly keyState: PersistentMemoryKeyState;
  readonly keyId?: string;
  readonly algorithm?: string;
  readonly createdAt?: string;
}

export interface PersistentMemoryGrantBoundary {
  readonly state: PersistentMemoryGrantState;
  readonly id: string;
  readonly scope: MemoryScope;
  readonly purpose: string;
  readonly maxSensitivity: MemorySensitivity;
  readonly dataBoundary: PersistentMemoryDataBoundary;
  readonly retention: RetentionPolicy;
  readonly grantedAt?: string;
  readonly expiresAt?: string;
  readonly revokedAt?: string;
}

export interface PersistentMemoryPolicySnapshot {
  readonly outcome: PersistentMemoryPolicyOutcome;
  readonly evaluatedAt: string;
  readonly reason: string;
  readonly actionKind: "persist_local_memory";
  readonly dataBoundary: PersistentMemoryDataBoundary;
  readonly retention: RetentionPolicy;
  readonly confirmationReceiptId?: string;
}

export interface PersistentMemoryCleanupBoundary {
  readonly state: PersistentMemoryCleanupState;
  readonly targets: readonly PersistentMemoryCleanupTarget[];
  readonly requiredAt?: string;
  readonly completedAt?: string;
}

export interface PersistentMemoryWriteBoundary {
  readonly runtimeState: PersistentMemoryRuntimeState;
  readonly evaluatedAt: string;
  readonly encryption: PersistentMemoryEncryptionBoundary;
  readonly grant?: PersistentMemoryGrantBoundary;
  readonly policy: PersistentMemoryPolicySnapshot;
  readonly retentionCleanup: PersistentMemoryCleanupBoundary;
  readonly revocationCleanup: PersistentMemoryCleanupBoundary;
}

export type PersistentMemoryBoundaryStatus =
  | "ready"
  | "locked"
  | "paused"
  | "denied";

export type PersistentMemoryBoundaryBlockReason =
  | "invalid_persistent_boundary"
  | "persistent_memory_locked"
  | "persistent_memory_paused"
  | "encryption_required"
  | "no_persistent_key"
  | "persistent_key_locked"
  | "persistent_key_rotation_required"
  | "no_active_persistence_grant"
  | "persistence_denied"
  | "persistence_grant_revoked"
  | "persistence_grant_expired"
  | "persistence_scope_mismatch"
  | "persistence_purpose_mismatch"
  | "persistence_sensitivity_mismatch"
  | "persistence_data_boundary_mismatch"
  | "persistence_retention_mismatch"
  | "persistent_entry_expired"
  | "retention_cleanup_required"
  | "revocation_cleanup_required"
  | "raw_sensitive_content_not_allowed"
  | "invalid_persistent_entry"
  | "policy_not_allowed";

export type PersistentMemoryBoundaryReason =
  | "persistent_write_allowed"
  | PersistentMemoryBoundaryBlockReason;

export interface PersistentMemoryBoundaryDecision {
  readonly outcome: "allowed" | "blocked";
  readonly status: PersistentMemoryBoundaryStatus;
  readonly reason: PersistentMemoryBoundaryReason;
  readonly evaluatedAt: string;
  readonly constraints: readonly string[];
}

export type MemoryPolicyErrorCode =
  | "duplicate_id"
  | "invalid_entry"
  | "raw_sensitive_content_not_allowed"
  | "sensitive_data_not_redacted";

export class MemoryPolicyError extends Error {
  public readonly code: MemoryPolicyErrorCode;

  public constructor(code: MemoryPolicyErrorCode, message: string) {
    super(message);
    this.name = "MemoryPolicyError";
    this.code = code;
  }
}

export type MemoryClock = () => string;

const defaultClock: MemoryClock = () => new Date().toISOString();
const blockedContentClassifications: readonly MemoryContentClassification[] = [
  "raw_screen",
  "raw_message",
  "raw_audio",
  "raw_video",
  "credential",
  "token",
  "full_prompt",
];
const memoryContentClassifications: readonly MemoryContentClassification[] = [
  "derived_summary",
  "user_preference",
  "redacted_fact",
  ...blockedContentClassifications,
];
const redactedDataCategories: readonly RedactedDataCategory[] = [
  "screen_content",
  "message_content",
  "audio_content",
  "video_content",
  "credential",
  "token",
  "full_prompt",
  "personal_identifier",
];
const maxAuditReferenceLength = 256;
const persistentMemoryDataBoundaries: readonly PersistentMemoryDataBoundary[] =
  ["local_ephemeral", "local_persistent", "external"];
const persistentMemoryKeyStates: readonly PersistentMemoryKeyState[] = [
  "missing",
  "locked",
  "available",
  "rotation_required",
];
const persistentMemoryRuntimeStates: readonly PersistentMemoryRuntimeState[] =
  ["active", "paused", "locked"];
const persistentMemoryGrantStates: readonly PersistentMemoryGrantState[] = [
  "granted",
  "denied",
  "revoked",
  "expired",
];
const persistentMemoryPolicyOutcomes: readonly PersistentMemoryPolicyOutcome[] =
  ["blocked", "requires_confirmation", "allowed"];
const persistentMemoryCleanupStates: readonly PersistentMemoryCleanupState[] =
  ["not_required", "required", "completed", "failed"];
const persistentMemoryCleanupTargets: readonly PersistentMemoryCleanupTarget[] =
  ["primary_store", "index", "embedding", "cache", "export", "backup"];
const persistentWriteConstraints: readonly string[] = [
  "encrypt_at_rest_before_persistence",
  "require_active_scope_purpose_grant",
  "evaluate_policy_immediately_before_write",
  "block_writes_until_required_cleanup_completes",
  "store_minimized_non_raw_memory_only",
];

function parseTimestamp(timestamp: unknown): number | undefined {
  if (typeof timestamp !== "string") {
    return undefined;
  }
  const parsed = Date.parse(timestamp);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function copyEntry(entry: MemoryEntry): MemoryEntry {
  try {
    return structuredClone(entry);
  } catch {
    throw new MemoryPolicyError(
      "invalid_entry",
      "Memory content and metadata must be safely copyable.",
    );
  }
}

function isValidScope(scope: unknown): scope is MemoryScope {
  return (
    typeof scope === "string" &&
    scope === "session" ||
    (typeof scope === "string" &&
      (scope === "user_preferences" ||
        (scope.startsWith("project:") && scope.length > "project:".length)))
  );
}

function isMemorySensitivity(value: unknown): value is MemorySensitivity {
  return (
    value === "public" ||
    value === "personal" ||
    value === "sensitive" ||
    value === "highly_sensitive"
  );
}

function isRetentionPolicy(value: unknown): value is RetentionPolicy {
  return (
    value === "do_not_store" ||
    value === "session" ||
    value === "expires_at"
  );
}

function retentionRank(retention: RetentionPolicy): number {
  switch (retention) {
    case "do_not_store":
      return 0;
    case "session":
      return 1;
    case "expires_at":
      return 2;
  }
}

function isContentClassification(
  value: unknown,
): value is MemoryContentClassification {
  return memoryContentClassifications.includes(
    value as MemoryContentClassification,
  );
}

function hasValidRedactionMetadata(
  redaction: unknown,
): redaction is RedactionMetadata {
  if (redaction === null || typeof redaction !== "object") {
    return false;
  }

  const candidate = redaction as Partial<RedactionMetadata>;
  return (
    (candidate.status === "not_required" || candidate.status === "redacted") &&
    Array.isArray(candidate.removedCategories) &&
    candidate.removedCategories.every((category) =>
      redactedDataCategories.includes(category),
    ) &&
    (candidate.redactedAt === undefined ||
      typeof candidate.redactedAt === "string")
  );
}

function hasValidAuditMetadata(audit: unknown): audit is MemoryAuditMetadata {
  if (audit === null || typeof audit !== "object") {
    return false;
  }

  const candidate = audit as Partial<MemoryAuditMetadata>;
  return (
    (candidate.createdBy === "user" ||
      candidate.createdBy === "system_derived" ||
      candidate.createdBy === "mock") &&
    typeof candidate.recordedAt === "string" &&
    isBoundedAuditReference(candidate.consentReference) &&
    (candidate.sourceReferences === undefined ||
      (Array.isArray(candidate.sourceReferences) &&
        candidate.sourceReferences.every(isBoundedAuditReference)))
  );
}

function isBoundedAuditReference(reference: unknown): reference is string {
  return (
    typeof reference === "string" &&
    reference.trim().length > 0 &&
    reference.length <= maxAuditReferenceLength
  );
}

function isPersistentMemoryDataBoundary(
  value: unknown,
): value is PersistentMemoryDataBoundary {
  return persistentMemoryDataBoundaries.includes(
    value as PersistentMemoryDataBoundary,
  );
}

function isPersistentMemoryKeyState(
  value: unknown,
): value is PersistentMemoryKeyState {
  return persistentMemoryKeyStates.includes(
    value as PersistentMemoryKeyState,
  );
}

function isPersistentMemoryRuntimeState(
  value: unknown,
): value is PersistentMemoryRuntimeState {
  return persistentMemoryRuntimeStates.includes(
    value as PersistentMemoryRuntimeState,
  );
}

function isPersistentMemoryGrantState(
  value: unknown,
): value is PersistentMemoryGrantState {
  return persistentMemoryGrantStates.includes(
    value as PersistentMemoryGrantState,
  );
}

function isPersistentMemoryPolicyOutcome(
  value: unknown,
): value is PersistentMemoryPolicyOutcome {
  return persistentMemoryPolicyOutcomes.includes(
    value as PersistentMemoryPolicyOutcome,
  );
}

function isPersistentMemoryCleanupState(
  value: unknown,
): value is PersistentMemoryCleanupState {
  return persistentMemoryCleanupStates.includes(
    value as PersistentMemoryCleanupState,
  );
}

function isPersistentMemoryCleanupTarget(
  value: unknown,
): value is PersistentMemoryCleanupTarget {
  return persistentMemoryCleanupTargets.includes(
    value as PersistentMemoryCleanupTarget,
  );
}

function requiresRedaction(entry: MemoryEntry): boolean {
  return (
    entry.sensitivity === "sensitive" ||
    entry.contentClassification === "redacted_fact"
  );
}

function hasAuditReferenceToForget(
  entry: MemoryEntry,
  consentReference: string,
): boolean {
  return entry.audit.consentReference === consentReference;
}

function sensitivityRank(sensitivity: MemorySensitivity): number {
  switch (sensitivity) {
    case "public":
      return 0;
    case "personal":
      return 1;
    case "sensitive":
      return 2;
    case "highly_sensitive":
      return 3;
  }
}

function redactionMetadataIsComplete(
  entry: MemoryEntry,
  now: number,
  createdAt: number,
  recordedAt: number,
): boolean {
  if (entry.redaction.status === "not_required") {
    return (
      entry.redaction.removedCategories.length === 0 &&
      entry.redaction.redactedAt === undefined
    );
  }

  const redactedAt =
    entry.redaction.redactedAt === undefined
      ? undefined
      : parseTimestamp(entry.redaction.redactedAt);

  return (
    entry.redaction.removedCategories.length > 0 &&
    redactedAt !== undefined &&
    redactedAt >= createdAt &&
    redactedAt >= recordedAt &&
    redactedAt <= now
  );
}

function persistentBoundaryEvaluatedAt(
  boundary: unknown,
): string {
  if (boundary !== null && typeof boundary === "object") {
    const candidate = boundary as Partial<PersistentMemoryWriteBoundary>;
    if (typeof candidate.evaluatedAt === "string") {
      return candidate.evaluatedAt;
    }
  }

  return "";
}

function persistentBoundaryDecision(
  outcome: "allowed" | "blocked",
  status: PersistentMemoryBoundaryStatus,
  reason: PersistentMemoryBoundaryReason,
  evaluatedAt: string,
): PersistentMemoryBoundaryDecision {
  return {
    outcome,
    status,
    reason,
    evaluatedAt,
    constraints: persistentWriteConstraints,
  };
}

function persistentBoundaryBlocked(
  boundary: unknown,
  status: PersistentMemoryBoundaryStatus,
  reason: PersistentMemoryBoundaryBlockReason,
): PersistentMemoryBoundaryDecision {
  return persistentBoundaryDecision(
    "blocked",
    status,
    reason,
    persistentBoundaryEvaluatedAt(boundary),
  );
}

function hasValidPersistentEncryptionBoundary(
  encryption: unknown,
): encryption is PersistentMemoryEncryptionBoundary {
  if (encryption === null || typeof encryption !== "object") {
    return false;
  }

  const candidate = encryption as Partial<PersistentMemoryEncryptionBoundary>;
  return (
    candidate.required === true &&
    isPersistentMemoryKeyState(candidate.keyState) &&
    (candidate.keyId === undefined ||
      isBoundedAuditReference(candidate.keyId)) &&
    (candidate.algorithm === undefined ||
      isBoundedAuditReference(candidate.algorithm)) &&
    (candidate.createdAt === undefined ||
      parseTimestamp(candidate.createdAt) !== undefined)
  );
}

function hasValidPersistentGrantBoundary(
  grant: unknown,
): grant is PersistentMemoryGrantBoundary {
  if (grant === null || typeof grant !== "object") {
    return false;
  }

  const candidate = grant as Partial<PersistentMemoryGrantBoundary>;
  return (
    isPersistentMemoryGrantState(candidate.state) &&
    isBoundedAuditReference(candidate.id) &&
    isValidScope(candidate.scope) &&
    typeof candidate.purpose === "string" &&
    candidate.purpose.trim().length > 0 &&
    isMemorySensitivity(candidate.maxSensitivity) &&
    isPersistentMemoryDataBoundary(candidate.dataBoundary) &&
    isRetentionPolicy(candidate.retention) &&
    (candidate.grantedAt === undefined ||
      parseTimestamp(candidate.grantedAt) !== undefined) &&
    (candidate.expiresAt === undefined ||
      parseTimestamp(candidate.expiresAt) !== undefined) &&
    (candidate.revokedAt === undefined ||
      parseTimestamp(candidate.revokedAt) !== undefined)
  );
}

function hasValidPersistentPolicySnapshot(
  policy: unknown,
): policy is PersistentMemoryPolicySnapshot {
  if (policy === null || typeof policy !== "object") {
    return false;
  }

  const candidate = policy as Partial<PersistentMemoryPolicySnapshot>;
  return (
    candidate.actionKind === "persist_local_memory" &&
    isPersistentMemoryPolicyOutcome(candidate.outcome) &&
    parseTimestamp(candidate.evaluatedAt) !== undefined &&
    typeof candidate.reason === "string" &&
    candidate.reason.trim().length > 0 &&
    isPersistentMemoryDataBoundary(candidate.dataBoundary) &&
    isRetentionPolicy(candidate.retention) &&
    (candidate.confirmationReceiptId === undefined ||
      isBoundedAuditReference(candidate.confirmationReceiptId))
  );
}

function hasValidPersistentCleanupBoundary(
  cleanup: unknown,
): cleanup is PersistentMemoryCleanupBoundary {
  if (cleanup === null || typeof cleanup !== "object") {
    return false;
  }

  const candidate = cleanup as Partial<PersistentMemoryCleanupBoundary>;
  return (
    isPersistentMemoryCleanupState(candidate.state) &&
    Array.isArray(candidate.targets) &&
    candidate.targets.every(isPersistentMemoryCleanupTarget) &&
    (candidate.requiredAt === undefined ||
      parseTimestamp(candidate.requiredAt) !== undefined) &&
    (candidate.completedAt === undefined ||
      parseTimestamp(candidate.completedAt) !== undefined)
  );
}

function hasValidPersistentWriteBoundary(
  boundary: unknown,
): boundary is PersistentMemoryWriteBoundary {
  if (boundary === null || typeof boundary !== "object") {
    return false;
  }

  const candidate = boundary as Partial<PersistentMemoryWriteBoundary>;
  return (
    isPersistentMemoryRuntimeState(candidate.runtimeState) &&
    parseTimestamp(candidate.evaluatedAt) !== undefined &&
    hasValidPersistentEncryptionBoundary(candidate.encryption) &&
    (candidate.grant === undefined ||
      hasValidPersistentGrantBoundary(candidate.grant)) &&
    hasValidPersistentPolicySnapshot(candidate.policy) &&
    hasValidPersistentCleanupBoundary(candidate.retentionCleanup) &&
    hasValidPersistentCleanupBoundary(candidate.revocationCleanup)
  );
}

function persistentCleanupBlocksWrites(
  cleanup: PersistentMemoryCleanupBoundary,
): boolean {
  return cleanup.state === "required" || cleanup.state === "failed";
}

export function evaluatePersistentMemoryWriteBoundary(
  entry: MemoryEntry,
  boundary: PersistentMemoryWriteBoundary,
): PersistentMemoryBoundaryDecision;
export function evaluatePersistentMemoryWriteBoundary(
  entry: MemoryEntry,
  boundary: unknown,
): PersistentMemoryBoundaryDecision;
export function evaluatePersistentMemoryWriteBoundary(
  entry: MemoryEntry,
  boundary: unknown,
): PersistentMemoryBoundaryDecision {
  if (entry === null || typeof entry !== "object") {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "invalid_persistent_boundary",
    );
  }

  const candidate =
    boundary !== null && typeof boundary === "object"
      ? (boundary as Partial<PersistentMemoryWriteBoundary>)
      : undefined;

  if (
    candidate === undefined ||
    !isPersistentMemoryRuntimeState(candidate.runtimeState) ||
    parseTimestamp(candidate.evaluatedAt) === undefined ||
    candidate.encryption === null ||
    typeof candidate.encryption !== "object" ||
    !hasValidPersistentPolicySnapshot(candidate.policy) ||
    !hasValidPersistentCleanupBoundary(candidate.retentionCleanup) ||
    !hasValidPersistentCleanupBoundary(candidate.revocationCleanup)
  ) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "invalid_persistent_boundary",
    );
  }

  if (
    (candidate.encryption as Partial<
      PersistentMemoryEncryptionBoundary
    >).required !== true
  ) {
    return persistentBoundaryBlocked(boundary, "locked", "encryption_required");
  }

  if (!hasValidPersistentWriteBoundary(boundary)) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "invalid_persistent_boundary",
    );
  }

  const evaluatedAt = parseTimestamp(boundary.evaluatedAt);
  if (
    evaluatedAt === undefined ||
    boundary.policy.evaluatedAt !== boundary.evaluatedAt
  ) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "invalid_persistent_boundary",
    );
  }

  if (
    !isValidScope(entry.scope) ||
    typeof entry.purpose !== "string" ||
    entry.purpose.trim().length === 0 ||
    !isMemorySensitivity(entry.sensitivity) ||
    !isRetentionPolicy(entry.retention) ||
    !isContentClassification(entry.contentClassification)
  ) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "invalid_persistent_entry",
    );
  }

  if (boundary.runtimeState === "locked") {
    return persistentBoundaryBlocked(
      boundary,
      "locked",
      "persistent_memory_locked",
    );
  }

  if (boundary.runtimeState === "paused") {
    return persistentBoundaryBlocked(
      boundary,
      "paused",
      "persistent_memory_paused",
    );
  }

  if (boundary.encryption.keyState === "missing") {
    return persistentBoundaryBlocked(boundary, "locked", "no_persistent_key");
  }

  if (boundary.encryption.keyState === "locked") {
    return persistentBoundaryBlocked(
      boundary,
      "locked",
      "persistent_key_locked",
    );
  }

  if (boundary.encryption.keyState === "rotation_required") {
    return persistentBoundaryBlocked(
      boundary,
      "locked",
      "persistent_key_rotation_required",
    );
  }

  if (boundary.grant === undefined) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "no_active_persistence_grant",
    );
  }

  if (boundary.grant.state === "denied") {
    return persistentBoundaryBlocked(boundary, "denied", "persistence_denied");
  }

  if (
    boundary.grant.state === "revoked" ||
    boundary.grant.revokedAt !== undefined
  ) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "persistence_grant_revoked",
    );
  }

  const grantExpiresAt =
    boundary.grant.expiresAt === undefined
      ? undefined
      : parseTimestamp(boundary.grant.expiresAt);
  if (
    boundary.grant.state === "expired" ||
    (grantExpiresAt !== undefined && grantExpiresAt <= evaluatedAt)
  ) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "persistence_grant_expired",
    );
  }

  if (boundary.grant.scope !== entry.scope) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "persistence_scope_mismatch",
    );
  }

  if (boundary.grant.purpose !== entry.purpose) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "persistence_purpose_mismatch",
    );
  }

  if (
    !isMemorySensitivity(entry.sensitivity) ||
    sensitivityRank(entry.sensitivity) >
      sensitivityRank(boundary.grant.maxSensitivity)
  ) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "persistence_sensitivity_mismatch",
    );
  }

  if (
    boundary.grant.dataBoundary !== "local_persistent" ||
    boundary.policy.dataBoundary !== "local_persistent"
  ) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "persistence_data_boundary_mismatch",
    );
  }

  if (
    entry.retention !== "expires_at" ||
    boundary.grant.retention !== "expires_at" ||
    boundary.policy.retention !== "expires_at" ||
    retentionRank(entry.retention) > retentionRank(boundary.grant.retention)
  ) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "persistence_retention_mismatch",
    );
  }

  const entryExpiresAt =
    entry.expiresAt === undefined ? undefined : parseTimestamp(entry.expiresAt);
  if (entryExpiresAt === undefined || entryExpiresAt <= evaluatedAt) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "persistent_entry_expired",
    );
  }

  if (persistentCleanupBlocksWrites(boundary.retentionCleanup)) {
    return persistentBoundaryBlocked(
      boundary,
      "locked",
      "retention_cleanup_required",
    );
  }

  if (persistentCleanupBlocksWrites(boundary.revocationCleanup)) {
    return persistentBoundaryBlocked(
      boundary,
      "locked",
      "revocation_cleanup_required",
    );
  }

  if (
    blockedContentClassifications.includes(entry.contentClassification) ||
    entry.sensitivity === "highly_sensitive"
  ) {
    return persistentBoundaryBlocked(
      boundary,
      "denied",
      "raw_sensitive_content_not_allowed",
    );
  }

  if (boundary.policy.outcome !== "allowed") {
    return persistentBoundaryBlocked(boundary, "denied", "policy_not_allowed");
  }

  return persistentBoundaryDecision(
    "allowed",
    "ready",
    "persistent_write_allowed",
    boundary.evaluatedAt,
  );
}

export class InMemoryMemoryStore implements MemoryStore {
  private readonly entries = new Map<string, MemoryEntry>();
  private readonly clock: MemoryClock;

  public constructor(clock: MemoryClock = defaultClock) {
    this.clock = clock;
  }

  public async remember(entry: MemoryEntry): Promise<void> {
    if (entry === null || typeof entry !== "object") {
      throw new MemoryPolicyError(
        "invalid_entry",
        "Memory entry must be an object with complete policy metadata.",
      );
    }

    if (entry.retention === "do_not_store") {
      return;
    }

    if (
      !isRetentionPolicy(entry.retention) ||
      !isMemorySensitivity(entry.sensitivity) ||
      !isContentClassification(entry.contentClassification) ||
      !hasValidRedactionMetadata(entry.redaction) ||
      !hasValidAuditMetadata(entry.audit)
    ) {
      throw new MemoryPolicyError(
        "invalid_entry",
        "Memory classification, redaction, retention, and audit metadata must use known values.",
      );
    }

    const now = this.currentTime();
    const createdAt = parseTimestamp(entry.createdAt);
    const recordedAt = parseTimestamp(entry.audit.recordedAt);

    if (
      typeof entry.id !== "string" ||
      entry.id.trim().length === 0 ||
      !isValidScope(entry.scope) ||
      typeof entry.purpose !== "string" ||
      entry.purpose.trim().length === 0 ||
      createdAt === undefined ||
      createdAt > now ||
      recordedAt === undefined ||
      recordedAt < createdAt ||
      recordedAt > now ||
      (entry.audit.createdBy === "system_derived" &&
        (entry.audit.sourceReferences === undefined ||
          entry.audit.sourceReferences.length === 0))
    ) {
      throw new MemoryPolicyError(
        "invalid_entry",
        "Memory metadata must be complete, bounded, and use valid timestamps.",
      );
    }

    if (
      blockedContentClassifications.includes(entry.contentClassification) ||
      entry.sensitivity === "highly_sensitive"
    ) {
      throw new MemoryPolicyError(
        "raw_sensitive_content_not_allowed",
        "Raw screen, message, audio, video, credential, token, full-prompt, and highly sensitive content cannot be retained.",
      );
    }

    if (!redactionMetadataIsComplete(entry, now, createdAt, recordedAt)) {
      const code = requiresRedaction(entry)
        ? "sensitive_data_not_redacted"
        : "invalid_entry";
      throw new MemoryPolicyError(
        code,
        "Memory redaction metadata must be internally consistent and complete when redaction occurred.",
      );
    }

    if (requiresRedaction(entry) && entry.redaction.status !== "redacted") {
      throw new MemoryPolicyError(
        "sensitive_data_not_redacted",
        "Sensitive or redacted-fact memory requires completed redaction metadata.",
      );
    }

    if (entry.retention === "expires_at") {
      const expiresAt =
        entry.expiresAt === undefined
          ? undefined
          : parseTimestamp(entry.expiresAt);
      if (expiresAt === undefined || expiresAt <= createdAt) {
        throw new MemoryPolicyError(
          "invalid_entry",
          "Expiration must be a valid timestamp after creation.",
        );
      }

      if (expiresAt <= now) {
        return;
      }
    } else if (entry.expiresAt !== undefined) {
      throw new MemoryPolicyError(
        "invalid_entry",
        "Only expires_at retention may define expiresAt.",
      );
    }

    this.purgeExpired(now);

    if (this.entries.has(entry.id)) {
      throw new MemoryPolicyError(
        "duplicate_id",
        "Memory identifiers must be unique.",
      );
    }

    this.entries.set(entry.id, copyEntry(entry));
  }

  public async recall(query: MemoryQuery): Promise<readonly MemoryEntry[]> {
    if (query === null || typeof query !== "object") {
      return [];
    }

    if (
      !isValidScope(query.scope) ||
      typeof query.purpose !== "string" ||
      query.purpose.trim().length === 0 ||
      !Number.isFinite(query.limit) ||
      query.limit <= 0
    ) {
      return [];
    }

    this.purgeExpired(this.currentTime());

    return [...this.entries.values()]
      .filter(
        (entry) =>
          entry.scope === query.scope && entry.purpose === query.purpose,
      )
      .slice(0, Math.floor(query.limit))
      .map(copyEntry);
  }

  public async forget(id: string): Promise<void> {
    if (typeof id !== "string" || id.trim().length === 0) {
      return;
    }

    this.entries.delete(id);
  }

  public async forgetScope(
    scope: MemoryScope,
    purpose?: string,
  ): Promise<void> {
    for (const [id, entry] of this.entries) {
      if (
        entry.scope === scope &&
        (purpose === undefined || entry.purpose === purpose)
      ) {
        this.entries.delete(id);
      }
    }
  }

  public async forgetConsentReference(
    consentReference: string,
  ): Promise<void> {
    if (
      typeof consentReference !== "string" ||
      consentReference.trim().length === 0
    ) {
      return;
    }

    for (const [id, entry] of this.entries) {
      if (hasAuditReferenceToForget(entry, consentReference)) {
        this.entries.delete(id);
      }
    }
  }

  public async clearExpired(): Promise<void> {
    this.purgeExpired(this.currentTime());
  }

  public async clearSession(): Promise<void> {
    for (const [id, entry] of this.entries) {
      if (entry.retention === "session") {
        this.entries.delete(id);
      }
    }
  }

  private currentTime(): number {
    const now = parseTimestamp(this.clock());
    if (now === undefined) {
      throw new MemoryPolicyError(
        "invalid_entry",
        "Memory clock must return a valid ISO 8601 timestamp.",
      );
    }
    return now;
  }

  private purgeExpired(now: number): void {
    for (const [id, entry] of this.entries) {
      if (entry.retention !== "expires_at") {
        continue;
      }

      const expiresAt =
        entry.expiresAt === undefined
          ? undefined
          : parseTimestamp(entry.expiresAt);
      if (expiresAt === undefined || expiresAt <= now) {
        this.entries.delete(id);
      }
    }
  }
}
