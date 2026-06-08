import {
  dataBoundaries,
  dataSensitivities,
  permissionRetentions,
  policyOutcomes,
} from "@vigilith/permissions";
import type {
  DataBoundary,
  DataSensitivity,
  PermissionRetention,
  PolicyOutcome,
} from "@vigilith/permissions";

export type ModelProviderMode = "noop" | "mock";

export type ModelResponseStatus = "noop" | "synthetic_response";

export interface ModelPermissionReference {
  readonly permissionGrantId: string;
  readonly scope: string;
  readonly purpose: string;
}

export interface ModelRedactionMetadata {
  readonly redacted: true;
  readonly rawPromptIncluded: false;
  readonly fullContextIncluded: false;
  readonly rawSensitiveInputIncluded: false;
  readonly credentialMaterialIncluded: false;
  readonly bearerMaterialIncluded: false;
}

export interface ModelInputSummary {
  readonly fieldCount: number;
  readonly itemCount?: number;
  readonly byteCount?: number;
  readonly redacted: true;
  readonly containsRawSensitiveInput: false;
}

export interface ModelPolicyMetadata {
  readonly evaluationRequired: true;
  readonly bypassAllowed: false;
  readonly outcome?: PolicyOutcome;
  readonly decisionId?: string;
  readonly evaluatedAt?: string;
  readonly reason?: string;
  readonly constraints: readonly string[];
}

export interface ModelRequest {
  readonly id: string;
  readonly requestedAt: string;
  readonly purpose: string;
  readonly scope: string;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly permissionReferences: readonly ModelPermissionReference[];
  readonly policyEvaluationRequired: true;
  readonly policy: ModelPolicyMetadata;
  readonly redaction: ModelRedactionMetadata;
  readonly inputSummary: ModelInputSummary;
}

export interface ModelOutputSummary {
  readonly kind: "synthetic_text";
  readonly text: string;
  readonly redacted: true;
  readonly synthetic: true;
  readonly containsRawSensitiveOutput: false;
}

export interface ModelInvocationMetadata {
  readonly mode: ModelProviderMode;
  readonly externalIo: false;
  readonly retainsInput: false;
  readonly acceptsRawPrompt: false;
  readonly acceptsFullContext: false;
  readonly acceptsCredentialMaterial: false;
  readonly acceptsBearerMaterial: false;
}

export interface ModelResponse {
  readonly id: string;
  readonly requestId: string;
  readonly providerId: string;
  readonly respondedAt: string;
  readonly status: ModelResponseStatus;
  readonly purpose: string;
  readonly scope: string;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly permissionReferences: readonly ModelPermissionReference[];
  readonly policyEvaluationRequired: true;
  readonly policy: ModelPolicyMetadata;
  readonly redaction: ModelRedactionMetadata;
  readonly output: ModelOutputSummary;
  readonly invocation: ModelInvocationMetadata;
  readonly modelInvocationPerformed: false;
}

export interface ModelProvider {
  readonly providerId: string;
  readonly mode: ModelProviderMode;
  generate(request: ModelRequest): Promise<ModelResponse>;
}

export interface ModelInputSummaryCounts {
  readonly fieldCount: number;
  readonly itemCount?: number;
  readonly byteCount?: number;
}

const requestKeys = [
  "id",
  "requestedAt",
  "purpose",
  "scope",
  "sensitivity",
  "dataBoundary",
  "retention",
  "permissionReferences",
  "policyEvaluationRequired",
  "policy",
  "redaction",
  "inputSummary",
] as const;

const permissionReferenceKeys = [
  "permissionGrantId",
  "scope",
  "purpose",
] as const;

const policyKeys = [
  "evaluationRequired",
  "bypassAllowed",
  "outcome",
  "decisionId",
  "evaluatedAt",
  "reason",
  "constraints",
] as const;

const redactionKeys = [
  "redacted",
  "rawPromptIncluded",
  "fullContextIncluded",
  "rawSensitiveInputIncluded",
  "credentialMaterialIncluded",
  "bearerMaterialIncluded",
] as const;

const inputSummaryKeys = [
  "fieldCount",
  "itemCount",
  "byteCount",
  "redacted",
  "containsRawSensitiveInput",
] as const;

const safeRedactionFieldNames = new Set([
  "rawpromptincluded",
  "fullcontextincluded",
  "rawsensitiveinputincluded",
  "credentialmaterialincluded",
  "bearermaterialincluded",
  "containsrawsensitiveinput",
]);

const forbiddenRawFieldFragments = [
  "prompt",
  "message",
  "context",
  "secret",
  "token",
  "credential",
  "password",
  "apikey",
] as const;

const defaultRedactionMetadata: ModelRedactionMetadata = {
  redacted: true,
  rawPromptIncluded: false,
  fullContextIncluded: false,
  rawSensitiveInputIncluded: false,
  credentialMaterialIncluded: false,
  bearerMaterialIncluded: false,
};

export function createModelRedactionMetadata(): ModelRedactionMetadata {
  return { ...defaultRedactionMetadata };
}

export function createModelInputSummary(
  counts: ModelInputSummaryCounts,
): ModelInputSummary {
  return {
    fieldCount: safeCount(counts.fieldCount),
    ...(counts.itemCount === undefined
      ? {}
      : { itemCount: safeCount(counts.itemCount) }),
    ...(counts.byteCount === undefined
      ? {}
      : { byteCount: safeCount(counts.byteCount) }),
    redacted: true,
    containsRawSensitiveInput: false,
  };
}

export function createModelRequest(input: unknown): ModelRequest {
  return normalizeModelRequest(input);
}

export function normalizeModelRequest(input: unknown): ModelRequest {
  rejectForbiddenRawFields(input);

  if (!isRecord(input)) {
    throw new TypeError("Model request must be an object.");
  }

  requireOnlyKeys(input, requestKeys, "Model request");

  const id = readNonEmptyString(input, "id", "Model request");
  const requestedAt = readNonEmptyString(
    input,
    "requestedAt",
    "Model request",
  );
  const purpose = readNonEmptyString(input, "purpose", "Model request");
  const scope = readNonEmptyString(input, "scope", "Model request");
  const sensitivity = readSensitivity(input.sensitivity);
  const dataBoundary = readDataBoundary(input.dataBoundary);
  const retention = readRetention(input.retention);
  const permissionReferences = readPermissionReferences(
    input.permissionReferences,
  );
  const policyEvaluationRequired = input.policyEvaluationRequired;
  const policy = readPolicyMetadata(input.policy);
  const redaction = readRedactionMetadata(input.redaction);
  const inputSummary = readInputSummary(input.inputSummary);

  if (policyEvaluationRequired !== true) {
    throw new TypeError(
      "Model request policyEvaluationRequired must be true.",
    );
  }

  return {
    id,
    requestedAt,
    purpose,
    scope,
    sensitivity,
    dataBoundary,
    retention,
    permissionReferences,
    policyEvaluationRequired: true,
    policy,
    redaction,
    inputSummary,
  };
}

export class NoopModelProvider implements ModelProvider {
  readonly providerId: string;
  readonly mode = "noop" as const;

  constructor(providerId = "noop-model-provider") {
    this.providerId = providerId;
  }

  async generate(request: ModelRequest): Promise<ModelResponse> {
    const normalized = normalizeModelRequest(request);

    return createModelResponse(
      normalized,
      this.providerId,
      this.mode,
      "noop",
      "No model invocation performed.",
    );
  }
}

export class MockModelProvider implements ModelProvider {
  readonly providerId: string;
  readonly mode = "mock" as const;

  constructor(providerId = "mock-model-provider") {
    this.providerId = providerId;
  }

  async generate(request: ModelRequest): Promise<ModelResponse> {
    const normalized = normalizeModelRequest(request);
    const itemCount = normalized.inputSummary.itemCount ?? 0;
    const byteCount = normalized.inputSummary.byteCount ?? 0;

    return createModelResponse(
      normalized,
      this.providerId,
      this.mode,
      "synthetic_response",
      [
        "Synthetic mock response from redacted metadata only.",
        `fields=${normalized.inputSummary.fieldCount}`,
        `items=${itemCount}`,
        `bytes=${byteCount}`,
      ].join(" "),
    );
  }
}

function createModelResponse(
  request: ModelRequest,
  providerId: string,
  mode: ModelProviderMode,
  status: ModelResponseStatus,
  text: string,
): ModelResponse {
  return {
    id: `${request.id}:${providerId}:${status}`,
    requestId: request.id,
    providerId,
    respondedAt: request.requestedAt,
    status,
    purpose: request.purpose,
    scope: request.scope,
    sensitivity: request.sensitivity,
    dataBoundary: request.dataBoundary,
    retention: request.retention,
    permissionReferences: request.permissionReferences.map(
      clonePermissionReference,
    ),
    policyEvaluationRequired: true,
    policy: clonePolicyMetadata(request.policy),
    redaction: { ...request.redaction },
    output: {
      kind: "synthetic_text",
      text,
      redacted: true,
      synthetic: true,
      containsRawSensitiveOutput: false,
    },
    invocation: {
      mode,
      externalIo: false,
      retainsInput: false,
      acceptsRawPrompt: false,
      acceptsFullContext: false,
      acceptsCredentialMaterial: false,
      acceptsBearerMaterial: false,
    },
    modelInvocationPerformed: false,
  };
}

function readPermissionReferences(
  value: unknown,
): readonly ModelPermissionReference[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new TypeError(
      "Model request permissionReferences must be a non-empty array.",
    );
  }

  return value.map((reference, index) => {
    if (!isRecord(reference)) {
      throw new TypeError(
        `Model request permissionReferences[${index}] must be an object.`,
      );
    }

    requireOnlyKeys(
      reference,
      permissionReferenceKeys,
      `Model request permissionReferences[${index}]`,
    );

    return {
      permissionGrantId: readNonEmptyString(
        reference,
        "permissionGrantId",
        `Model request permissionReferences[${index}]`,
      ),
      scope: readNonEmptyString(
        reference,
        "scope",
        `Model request permissionReferences[${index}]`,
      ),
      purpose: readNonEmptyString(
        reference,
        "purpose",
        `Model request permissionReferences[${index}]`,
      ),
    };
  });
}

function readPolicyMetadata(value: unknown): ModelPolicyMetadata {
  if (!isRecord(value)) {
    throw new TypeError("Model request policy must be an object.");
  }

  requireOnlyKeys(value, policyKeys, "Model request policy");

  if (value.evaluationRequired !== true) {
    throw new TypeError(
      "Model request policy.evaluationRequired must be true.",
    );
  }

  if (value.bypassAllowed !== false) {
    throw new TypeError("Model request policy.bypassAllowed must be false.");
  }

  const constraints = readStringArray(
    value.constraints,
    "Model request policy.constraints",
  );
  const outcome = readOptionalPolicyOutcome(value.outcome);
  const decisionId = readOptionalNonEmptyString(
    value,
    "decisionId",
    "Model request policy",
  );
  const evaluatedAt = readOptionalNonEmptyString(
    value,
    "evaluatedAt",
    "Model request policy",
  );
  const reason = readOptionalNonEmptyString(
    value,
    "reason",
    "Model request policy",
  );

  return {
    evaluationRequired: true,
    bypassAllowed: false,
    ...(outcome === undefined ? {} : { outcome }),
    ...(decisionId === undefined ? {} : { decisionId }),
    ...(evaluatedAt === undefined ? {} : { evaluatedAt }),
    ...(reason === undefined ? {} : { reason }),
    constraints,
  };
}

function readRedactionMetadata(value: unknown): ModelRedactionMetadata {
  if (!isRecord(value)) {
    throw new TypeError("Model request redaction must be an object.");
  }

  requireOnlyKeys(value, redactionKeys, "Model request redaction");

  if (
    value.redacted !== true ||
    value.rawPromptIncluded !== false ||
    value.fullContextIncluded !== false ||
    value.rawSensitiveInputIncluded !== false ||
    value.credentialMaterialIncluded !== false ||
    value.bearerMaterialIncluded !== false
  ) {
    throw new TypeError(
      "Model request redaction must confirm redacted metadata only.",
    );
  }

  return { ...defaultRedactionMetadata };
}

function readInputSummary(value: unknown): ModelInputSummary {
  if (!isRecord(value)) {
    throw new TypeError("Model request inputSummary must be an object.");
  }

  requireOnlyKeys(value, inputSummaryKeys, "Model request inputSummary");

  if (value.redacted !== true) {
    throw new TypeError("Model request inputSummary.redacted must be true.");
  }

  if (value.containsRawSensitiveInput !== false) {
    throw new TypeError(
      "Model request inputSummary must not contain raw sensitive input.",
    );
  }

  return createModelInputSummary({
    fieldCount: readCount(value, "fieldCount", true),
    ...readOptionalCount(value, "itemCount"),
    ...readOptionalCount(value, "byteCount"),
  });
}

function readSensitivity(value: unknown): DataSensitivity {
  if (!dataSensitivities.includes(value as DataSensitivity)) {
    throw new TypeError(
      "Model request sensitivity must be a known data sensitivity.",
    );
  }

  return value as DataSensitivity;
}

function readDataBoundary(value: unknown): DataBoundary {
  if (!dataBoundaries.includes(value as DataBoundary)) {
    throw new TypeError(
      "Model request dataBoundary must be a known data boundary.",
    );
  }

  return value as DataBoundary;
}

function readRetention(value: unknown): PermissionRetention {
  if (!permissionRetentions.includes(value as PermissionRetention)) {
    throw new TypeError(
      "Model request retention must be a known retention value.",
    );
  }

  return value as PermissionRetention;
}

function readOptionalPolicyOutcome(value: unknown): PolicyOutcome | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (!policyOutcomes.includes(value as PolicyOutcome)) {
    throw new TypeError(
      "Model request policy.outcome must be a known policy outcome.",
    );
  }

  return value as PolicyOutcome;
}

function clonePermissionReference(
  reference: ModelPermissionReference,
): ModelPermissionReference {
  return {
    permissionGrantId: reference.permissionGrantId,
    scope: reference.scope,
    purpose: reference.purpose,
  };
}

function clonePolicyMetadata(policy: ModelPolicyMetadata): ModelPolicyMetadata {
  return {
    evaluationRequired: true,
    bypassAllowed: false,
    ...(policy.outcome === undefined ? {} : { outcome: policy.outcome }),
    ...(policy.decisionId === undefined
      ? {}
      : { decisionId: policy.decisionId }),
    ...(policy.evaluatedAt === undefined
      ? {}
      : { evaluatedAt: policy.evaluatedAt }),
    ...(policy.reason === undefined ? {} : { reason: policy.reason }),
    constraints: [...policy.constraints],
  };
}

function rejectForbiddenRawFields(value: unknown): void {
  const seen = new WeakSet<object>();
  const visit = (candidate: unknown, path: string): void => {
    if (typeof candidate !== "object" || candidate === null) {
      return;
    }

    if (seen.has(candidate)) {
      return;
    }

    seen.add(candidate);

    if (Array.isArray(candidate)) {
      candidate.forEach((item, index) => visit(item, `${path}[${index}]`));
      return;
    }

    for (const [key, nested] of Object.entries(candidate)) {
      if (isForbiddenRawFieldName(key)) {
        throw new TypeError(
          `Model request contains forbidden raw field ${path}.${key}.`,
        );
      }

      visit(nested, `${path}.${key}`);
    }
  };

  visit(value, "$");
}

function isForbiddenRawFieldName(key: string): boolean {
  const normalized = normalizeFieldName(key);

  if (safeRedactionFieldNames.has(normalized)) {
    return false;
  }

  return forbiddenRawFieldFragments.some((fragment) =>
    normalized.includes(fragment),
  );
}

function normalizeFieldName(key: string): string {
  return key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function readStringArray(value: unknown, label: string): readonly string[] {
  if (!Array.isArray(value)) {
    throw new TypeError(`${label} must be an array.`);
  }

  return value.map((item, index) => {
    if (!isNonEmptyString(item)) {
      throw new TypeError(`${label}[${index}] must be a non-empty string.`);
    }

    return item;
  });
}

function readNonEmptyString(
  record: Record<string, unknown>,
  field: string,
  label: string,
): string {
  const value = record[field];

  if (!isNonEmptyString(value)) {
    throw new TypeError(`${label}.${field} must be a non-empty string.`);
  }

  return value;
}

function readOptionalNonEmptyString(
  record: Record<string, unknown>,
  field: string,
  label: string,
): string | undefined {
  if (record[field] === undefined) {
    return undefined;
  }

  return readNonEmptyString(record, field, label);
}

function safeCount(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(
      "Model input summary counts must be non-negative integers.",
    );
  }

  return value;
}

function readCount(
  record: Record<string, unknown>,
  field: "fieldCount" | "itemCount" | "byteCount",
  required: boolean,
): number {
  const value = record[field];

  if (value === undefined && !required) {
    return 0;
  }

  if (typeof value !== "number") {
    throw new TypeError(`Model request inputSummary.${field} must be a number.`);
  }

  return safeCount(value);
}

function readOptionalCount(
  record: Record<string, unknown>,
  field: "itemCount" | "byteCount",
): Pick<ModelInputSummaryCounts, "itemCount" | "byteCount"> {
  if (record[field] === undefined) {
    return {};
  }

  return { [field]: readCount(record, field, false) };
}

function requireOnlyKeys(
  record: Record<string, unknown>,
  allowedKeys: readonly string[],
  label: string,
): void {
  for (const key of Object.keys(record)) {
    if (!allowedKeys.includes(key)) {
      throw new TypeError(`${label} contains unsupported field ${key}.`);
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}
