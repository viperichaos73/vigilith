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
