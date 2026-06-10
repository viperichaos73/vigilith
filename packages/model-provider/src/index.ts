import {
  dataBoundaries,
  dataSensitivityRank,
  dataSensitivities,
  isPermissionGrantActiveForRequest,
  isWithinRetentionBoundary,
  permissionRetentions,
  policyOutcomes,
} from "@vigilith/permissions";
import type {
  DataBoundary,
  DataSensitivity,
  PermissionGrantRecord,
  PermissionRetention,
  PolicyOutcome,
} from "@vigilith/permissions";

export type ModelProviderMode = "noop" | "mock";

export type ModelResponseStatus = "noop" | "synthetic_response";

export const modelProviderAdapterModes = [
  "unavailable",
  "mock_only",
  "policy_required",
  "blocked",
  "paused",
  "revoked",
] as const;

export type ModelProviderAdapterMode =
  (typeof modelProviderAdapterModes)[number];

export type ModelProviderAdapterStatus = ModelProviderAdapterMode;

export interface ModelProviderAdapterManifest {
  readonly providerId: string;
  readonly mode: ModelProviderAdapterMode;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly requiresPolicy: true;
  readonly requiresRedaction: true;
  readonly modelInvocationPerformed: false;
  readonly externalIo: false;
  readonly networkCalled: false;
  readonly acceptsRawPrompt: false;
  readonly acceptsFullContext: false;
  readonly acceptsCredentialMaterial: false;
  readonly acceptsBearerMaterial: false;
}

export type ModelProviderAdapterEvaluationStatus = "accepted" | "blocked";

export type ModelProviderAdapterEvaluationReason =
  | "mock_only_request_accepted"
  | "manifest_malformed"
  | "request_malformed"
  | "provider_unavailable"
  | "provider_policy_required"
  | "provider_blocked"
  | "provider_paused"
  | "provider_revoked"
  | "policy_decision_not_allowed"
  | "data_boundary_mismatch"
  | "retention_exceeds_manifest"
  | "redaction_required";

export interface ModelProviderAdapterEvaluation {
  readonly kind: "model_provider_adapter_evaluation";
  readonly status: ModelProviderAdapterEvaluationStatus;
  readonly reason: ModelProviderAdapterEvaluationReason;
  readonly providerId: string;
  readonly mode: ModelProviderAdapterMode;
  readonly canAcceptMockOnlyRequest: boolean;
  readonly canPerformRealInvocation: false;
  readonly realInvocationAvailable: false;
  readonly modelInvocationPerformed: false;
  readonly externalIo: false;
  readonly networkCalled: false;
  readonly acceptsRawPrompt: false;
  readonly acceptsFullContext: false;
  readonly acceptsCredentialMaterial: false;
  readonly acceptsBearerMaterial: false;
  readonly requiresPolicy: true;
  readonly requiresRedaction: true;
  readonly constraints: readonly string[];
  readonly diagnostics: readonly string[];
}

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
  readonly networkCalled: false;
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
  readonly externalIo: false;
  readonly networkCalled: false;
  readonly acceptsRawPrompt: false;
  readonly acceptsFullContext: false;
  readonly acceptsCredentialMaterial: false;
  readonly acceptsBearerMaterial: false;
}

export interface ModelProvider {
  readonly providerId: string;
  readonly mode: ModelProviderMode;
  getProviderManifest(): ModelProviderAdapterManifest;
  generate(request: ModelRequest): Promise<ModelResponse>;
}

export const modelProviderAdapterComplianceModes = [
  "disabled",
  "mock",
  "noop",
  "synthetic",
] as const;

export type ModelProviderAdapterComplianceMode =
  (typeof modelProviderAdapterComplianceModes)[number];

export interface ModelProviderAdapterComplianceResult {
  readonly providerId: string;
  readonly adapterMode: ModelProviderAdapterComplianceMode;
  readonly requiresPolicy: true;
  readonly requiresRedaction: true;
  readonly modelInvocationPerformed: false;
  readonly externalIo: false;
  readonly networkCalled: false;
  readonly rawPromptIncluded: false;
  readonly fullContextIncluded: false;
  readonly credentialMaterialIncluded: false;
  readonly bearerMaterialIncluded: false;
}

export interface ModelProviderAdapterComplianceSource {
  readonly label: string;
  readonly text: string;
}

export interface ModelProviderAdapterComplianceInput {
  readonly manifest: unknown;
  readonly adapterResults?: readonly unknown[];
  readonly sourceFiles?: readonly ModelProviderAdapterComplianceSource[];
}

export interface ModelProviderAdapterComplianceCheck {
  readonly scope: "manifest" | "adapter_result" | "source";
  readonly subject: string;
  readonly requirement: string;
  readonly passed: boolean;
  readonly message: string;
}

export interface ModelProviderAdapterComplianceReport {
  readonly kind: "model_provider_adapter_compliance_report";
  readonly compliant: boolean;
  readonly providerId: string;
  readonly mode?: ModelProviderAdapterMode;
  readonly adapterResultCount: number;
  readonly sourceFileCount: number;
  readonly checks: readonly ModelProviderAdapterComplianceCheck[];
  readonly diagnostics: readonly string[];
}

export interface ModelInputSummaryCounts {
  readonly fieldCount: number;
  readonly itemCount?: number;
  readonly byteCount?: number;
}

export interface MinimizedModelContextSummary {
  readonly kind: "minimized_context_summary";
  readonly fieldCount: number;
  readonly itemCount?: number;
  readonly byteCount?: number;
  readonly redacted: true;
  readonly containsRawSensitiveInput: false;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
}

export type ModelRequestProtectionSignal =
  | "external"
  | "high_sensitivity"
  | "retained"
  | "cross_boundary"
  | "privacy_sensitive"
  | "credential_adjacent"
  | "provider_state_change";

export interface ModelRequestPipelinePolicyDecision {
  readonly outcome?: PolicyOutcome;
  readonly decisionId?: string;
  readonly evaluatedAt?: string;
  readonly reason?: string;
  readonly constraints?: readonly string[];
  readonly risk?: unknown;
  readonly confirmationRequest?: unknown;
  readonly confirmationReceiptId?: unknown;
}

export interface ModelRequestPipelineInput {
  readonly id: string;
  readonly requestedAt: string;
  readonly purpose: string;
  readonly scope: string;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly minimizedInput: MinimizedModelContextSummary;
  readonly permissionGrants: readonly PermissionGrantRecord[];
  readonly policyDecision?: ModelRequestPipelinePolicyDecision;
  readonly redaction?: ModelRedactionMetadata;
  readonly additionalProtectionSignals?: readonly ModelRequestProtectionSignal[];
}

export type ModelRequestPipelineFailClosedStatus =
  | "blocked"
  | "requires_confirmation";

export type ModelRequestPipelineFailureReason =
  | "forbidden_raw_input_field"
  | "malformed_pipeline_input"
  | "missing_policy_decision"
  | "policy_outcome_not_allowed"
  | "no_active_matching_permission_grant"
  | "input_sensitivity_exceeds_request"
  | "protected_boundary_requires_confirmation_or_blocked";

export type ModelRequestPipelineResult =
  | {
      readonly ok: true;
      readonly status: "created";
      readonly reason: "model_request_created";
      readonly request: ModelRequest;
      readonly protectedSignals: readonly ModelRequestProtectionSignal[];
      readonly modelInvocationPerformed: false;
      readonly providerInvoked: false;
      readonly externalIo: false;
      readonly networkCalled: false;
      readonly persisted: false;
      readonly actionExecuted: false;
      readonly performedEffects: readonly [];
    }
  | {
      readonly ok: false;
      readonly status: ModelRequestPipelineFailClosedStatus;
      readonly reason: ModelRequestPipelineFailureReason;
      readonly request: null;
      readonly protectedSignals: readonly ModelRequestProtectionSignal[];
      readonly modelInvocationPerformed: false;
      readonly providerInvoked: false;
      readonly externalIo: false;
      readonly networkCalled: false;
      readonly persisted: false;
      readonly actionExecuted: false;
      readonly performedEffects: readonly [];
    };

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

const adapterManifestKeys = [
  "providerId",
  "mode",
  "dataBoundary",
  "retention",
  "requiresPolicy",
  "requiresRedaction",
  "modelInvocationPerformed",
  "externalIo",
  "networkCalled",
  "acceptsRawPrompt",
  "acceptsFullContext",
  "acceptsCredentialMaterial",
  "acceptsBearerMaterial",
] as const;

const pipelineInputKeys = [
  "id",
  "requestedAt",
  "purpose",
  "scope",
  "sensitivity",
  "dataBoundary",
  "retention",
  "minimizedInput",
  "permissionGrants",
  "policyDecision",
  "redaction",
  "additionalProtectionSignals",
] as const;

const minimizedInputKeys = [
  "kind",
  "fieldCount",
  "itemCount",
  "byteCount",
  "redacted",
  "containsRawSensitiveInput",
  "sensitivity",
  "dataBoundary",
  "retention",
] as const;

const pipelinePolicyDecisionKeys = [
  "outcome",
  "decisionId",
  "evaluatedAt",
  "reason",
  "constraints",
  "risk",
  "confirmationRequest",
  "confirmationReceiptId",
] as const;

const safeSensitiveMetadataFieldNames = new Set([
  "rawpromptincluded",
  "fullcontextincluded",
  "rawsensitiveinputincluded",
  "credentialmaterialincluded",
  "bearermaterialincluded",
  "containsrawsensitiveinput",
  "acceptsrawprompt",
  "acceptsfullcontext",
  "acceptscredentialmaterial",
  "acceptsbearermaterial",
]);

const forbiddenRawFieldFragments = [
  "prompt",
  "message",
  "context",
  "screen",
  "audio",
  "video",
  "secret",
  "token",
  "bearer",
  "credential",
  "password",
  "apikey",
] as const;

const mockOnlyProviderConstraints = [
  "mock-only",
  "policy-engine-required",
  "redacted-summary-only",
  "no-real-model-invocation",
  "no-external-io",
  "no-network",
  "no-raw-prompt",
  "no-full-context",
  "no-credential-material",
  "no-bearer-material",
] as const;

const failClosedProviderConstraints = [
  "fail-closed",
  "policy-engine-required",
  "redacted-summary-only",
  "no-real-model-invocation",
  "no-external-io",
  "no-network",
  "no-raw-prompt",
  "no-full-context",
  "no-credential-material",
  "no-bearer-material",
] as const;

const forbiddenAdapterSourcePatterns = [
  {
    requirement: "no_network",
    name: "fetch",
    pattern: /\bfetch\s*\(/,
  },
  {
    requirement: "no_network",
    name: "HTTP/network module",
    pattern:
      /(?:from\s+|import\s*\(\s*)["'](?:node:)?(?:http|https|net|tls|dgram|dns)\b/,
  },
  {
    requirement: "no_network",
    name: "network client dependency",
    pattern:
      /["'](?:axios|got|ky|node-fetch|undici|ws|websocket|eventsource)["']/i,
  },
  {
    requirement: "no_network",
    name: "WebSocket",
    pattern: /\bWebSocket\s*\(/,
  },
  {
    requirement: "no_external_io",
    name: "filesystem import",
    pattern:
      /(?:from\s+|import\s*\(\s*)["'](?:node:)?fs(?:\/promises)?\b/,
  },
  {
    requirement: "no_external_io",
    name: "process or OS module",
    pattern:
      /(?:from\s+|import\s*\(\s*)["'](?:node:)?(?:child_process|process|os)\b/,
  },
  {
    requirement: "no_external_io",
    name: "filesystem operation",
    pattern:
      /\b(?:readFile|writeFile|appendFile|mkdir|rm|unlink|createReadStream|createWriteStream)\b/,
  },
  {
    requirement: "no_env",
    name: "process.env",
    pattern: /process\.env/,
  },
  {
    requirement: "no_key_read",
    name: "raw key/token variable",
    pattern:
      /\b(?:apiKey|api_key|accessToken|access_token|refreshToken|refresh_token|secretKey|secret_key|bearerToken|bearer_token)\b/,
  },
  {
    requirement: "no_provider_sdk",
    name: "provider SDK import",
    pattern:
      /["'](?:openai|@anthropic-ai\/sdk|@google\/generative-ai|@mistralai\/mistralai|cohere-ai|groq-sdk|ollama)["']/i,
  },
  {
    requirement: "no_provider_sdk",
    name: "provider SDK symbol",
    pattern:
      /\b(?:OpenAI|Anthropic|GoogleGenerativeAI|Mistral|CohereClient|Groq|Ollama)\b/,
  },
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

export function createModelProviderAdapterManifest(
  input: unknown,
): ModelProviderAdapterManifest {
  return normalizeModelProviderAdapterManifest(input);
}

export function normalizeModelProviderAdapterManifest(
  input: unknown,
): ModelProviderAdapterManifest {
  rejectForbiddenRawFields(input, "Model provider adapter manifest");

  if (!isRecord(input)) {
    throw new TypeError("Model provider adapter manifest must be an object.");
  }

  requireOnlyKeys(input, adapterManifestKeys, "Model provider adapter manifest");

  const providerId = readNonEmptyString(
    input,
    "providerId",
    "Model provider adapter manifest",
  );
  const mode = readAdapterMode(input.mode);
  const dataBoundary = readManifestDataBoundary(input.dataBoundary);
  const retention = readManifestRetention(input.retention);

  if (input.requiresPolicy !== true) {
    throw new TypeError(
      "Model provider adapter manifest requiresPolicy must be true.",
    );
  }

  if (input.requiresRedaction !== true) {
    throw new TypeError(
      "Model provider adapter manifest requiresRedaction must be true.",
    );
  }

  if (input.modelInvocationPerformed !== false) {
    throw new TypeError(
      "Model provider adapter manifest modelInvocationPerformed must be false.",
    );
  }

  if (input.externalIo !== false) {
    throw new TypeError(
      "Model provider adapter manifest externalIo must be false.",
    );
  }

  if (input.networkCalled !== false) {
    throw new TypeError(
      "Model provider adapter manifest networkCalled must be false.",
    );
  }

  if (
    input.acceptsRawPrompt !== false ||
    input.acceptsFullContext !== false ||
    input.acceptsCredentialMaterial !== false ||
    input.acceptsBearerMaterial !== false
  ) {
    throw new TypeError(
      "Model provider adapter manifest must reject raw prompt, full context, credential, and bearer material.",
    );
  }

  return {
    providerId,
    mode,
    dataBoundary,
    retention,
    requiresPolicy: true,
    requiresRedaction: true,
    modelInvocationPerformed: false,
    externalIo: false,
    networkCalled: false,
    acceptsRawPrompt: false,
    acceptsFullContext: false,
    acceptsCredentialMaterial: false,
    acceptsBearerMaterial: false,
  };
}

export function evaluateModelProviderAdapterForMockOnlyRequest(
  manifestInput: unknown,
  requestInput: unknown,
): ModelProviderAdapterEvaluation {
  let manifest: ModelProviderAdapterManifest;

  try {
    manifest = normalizeModelProviderAdapterManifest(manifestInput);
  } catch (error) {
    return blockedModelProviderAdapterEvaluation(
      "unknown-provider",
      "blocked",
      "manifest_malformed",
      [readErrorMessage(error)],
    );
  }

  let request: ModelRequest;

  try {
    request = normalizeModelRequest(requestInput);
  } catch (error) {
    return blockedModelProviderAdapterEvaluation(
      manifest.providerId,
      manifest.mode,
      "request_malformed",
      [readErrorMessage(error)],
    );
  }

  const blockedForMode = blockedReasonForAdapterMode(manifest.mode);
  if (blockedForMode !== undefined) {
    return blockedModelProviderAdapterEvaluation(
      manifest.providerId,
      manifest.mode,
      blockedForMode,
      [`provider mode ${manifest.mode} cannot accept a mock-only request`],
    );
  }

  if (request.policy.outcome !== "allowed") {
    return blockedModelProviderAdapterEvaluation(
      manifest.providerId,
      manifest.mode,
      "policy_decision_not_allowed",
      ["policy outcome must be allowed for a mock-only model request"],
    );
  }

  if (
    request.redaction.redacted !== true ||
    request.redaction.rawPromptIncluded !== false ||
    request.redaction.fullContextIncluded !== false ||
    request.redaction.credentialMaterialIncluded !== false ||
    request.redaction.bearerMaterialIncluded !== false ||
    request.inputSummary.redacted !== true ||
    request.inputSummary.containsRawSensitiveInput !== false
  ) {
    return blockedModelProviderAdapterEvaluation(
      manifest.providerId,
      manifest.mode,
      "redaction_required",
      ["mock-only model requests must contain redacted metadata only"],
    );
  }

  if (request.dataBoundary !== manifest.dataBoundary) {
    return blockedModelProviderAdapterEvaluation(
      manifest.providerId,
      manifest.mode,
      "data_boundary_mismatch",
      ["request data boundary must match the provider adapter manifest"],
    );
  }

  if (!isWithinRetentionBoundary(request.retention, manifest.retention)) {
    return blockedModelProviderAdapterEvaluation(
      manifest.providerId,
      manifest.mode,
      "retention_exceeds_manifest",
      ["request retention must stay within the provider adapter manifest"],
    );
  }

  return {
    kind: "model_provider_adapter_evaluation",
    status: "accepted",
    reason: "mock_only_request_accepted",
    providerId: manifest.providerId,
    mode: "mock_only",
    canAcceptMockOnlyRequest: true,
    canPerformRealInvocation: false,
    realInvocationAvailable: false,
    modelInvocationPerformed: false,
    externalIo: false,
    networkCalled: false,
    acceptsRawPrompt: false,
    acceptsFullContext: false,
    acceptsCredentialMaterial: false,
    acceptsBearerMaterial: false,
    requiresPolicy: true,
    requiresRedaction: true,
    constraints: [...mockOnlyProviderConstraints],
    diagnostics: [],
  };
}

export function createModelProviderAdapterComplianceReport(
  input: ModelProviderAdapterComplianceInput,
): ModelProviderAdapterComplianceReport {
  const checks: ModelProviderAdapterComplianceCheck[] = [];
  const diagnostics: string[] = [];
  let providerId = "unknown-provider";
  let mode: ModelProviderAdapterMode | undefined;

  try {
    const manifest = normalizeModelProviderAdapterManifest(input.manifest);
    providerId = manifest.providerId;
    mode = manifest.mode;
    addManifestComplianceChecks(manifest, checks);
  } catch (error) {
    diagnostics.push(readErrorMessage(error));
    pushComplianceCheck(
      checks,
      "manifest",
      "manifest",
      "manifest_contract",
      false,
      readErrorMessage(error),
    );
  }

  const adapterResults = input.adapterResults ?? [];
  adapterResults.forEach((result, index) =>
    addAdapterResultComplianceChecks(result, index, checks, diagnostics),
  );

  const sourceFiles = input.sourceFiles ?? [];
  sourceFiles.forEach((source) =>
    addAdapterSourceComplianceChecks(source, checks),
  );

  const compliant = checks.every((check) => check.passed);

  return {
    kind: "model_provider_adapter_compliance_report",
    compliant,
    providerId,
    ...(mode === undefined ? {} : { mode }),
    adapterResultCount: adapterResults.length,
    sourceFileCount: sourceFiles.length,
    checks,
    diagnostics,
  };
}

export function assertModelProviderAdapterCompliance(
  input: ModelProviderAdapterComplianceInput,
): ModelProviderAdapterComplianceReport {
  const report = createModelProviderAdapterComplianceReport(input);

  if (!report.compliant) {
    const failures = report.checks
      .filter((check) => !check.passed)
      .map(
        (check) =>
          `${check.scope}:${check.subject}:${check.requirement}: ${check.message}`,
      );

    throw new TypeError(
      `Model provider adapter compliance failed for ${report.providerId}: ${failures.join("; ")}`,
    );
  }

  return report;
}

function addManifestComplianceChecks(
  manifest: ModelProviderAdapterManifest,
  checks: ModelProviderAdapterComplianceCheck[],
): void {
  const subject = `manifest:${manifest.providerId}`;

  pushComplianceCheck(
    checks,
    "manifest",
    subject,
    "policy_required",
    manifest.requiresPolicy === true,
    "manifest must require policy evaluation",
  );
  pushComplianceCheck(
    checks,
    "manifest",
    subject,
    "redaction_required",
    manifest.requiresRedaction === true,
    "manifest must require redaction",
  );
  pushComplianceCheck(
    checks,
    "manifest",
    subject,
    "no_raw_prompt",
    manifest.acceptsRawPrompt === false,
    "manifest must reject raw prompts",
  );
  pushComplianceCheck(
    checks,
    "manifest",
    subject,
    "no_full_context",
    manifest.acceptsFullContext === false,
    "manifest must reject full context",
  );
  pushComplianceCheck(
    checks,
    "manifest",
    subject,
    "no_credential_material",
    manifest.acceptsCredentialMaterial === false,
    "manifest must reject credential material",
  );
  pushComplianceCheck(
    checks,
    "manifest",
    subject,
    "no_bearer_material",
    manifest.acceptsBearerMaterial === false,
    "manifest must reject bearer material",
  );
  pushComplianceCheck(
    checks,
    "manifest",
    subject,
    "no_network",
    manifest.networkCalled === false,
    "manifest must declare no network calls",
  );
  pushComplianceCheck(
    checks,
    "manifest",
    subject,
    "no_external_io",
    manifest.externalIo === false,
    "manifest must declare no external I/O",
  );
  pushComplianceCheck(
    checks,
    "manifest",
    subject,
    "model_invocation_not_performed",
    manifest.modelInvocationPerformed === false,
    "manifest must declare modelInvocationPerformed false",
  );
  pushComplianceCheck(
    checks,
    "manifest",
    subject,
    "mock_disabled_noop_or_synthetic_only",
    manifest.mode === "unavailable" || manifest.mode === "mock_only",
    "adapter manifest mode must remain disabled/unavailable or mock-only",
  );
}

function addAdapterResultComplianceChecks(
  result: unknown,
  index: number,
  checks: ModelProviderAdapterComplianceCheck[],
  diagnostics: string[],
): void {
  const subject = `adapter_result:${index}`;

  if (!isRecord(result)) {
    diagnostics.push(`${subject} must be an object.`);
    pushComplianceCheck(
      checks,
      "adapter_result",
      subject,
      "result_contract",
      false,
      "adapter result must be an object",
    );
    return;
  }

  const providerId = readComplianceProviderId(result);
  const resultSubject = `${subject}:${providerId}`;

  addBooleanFalseResultCheck(
    result,
    checks,
    resultSubject,
    "modelInvocationPerformed",
    "model_invocation_not_performed",
  );
  addBooleanFalseResultCheck(
    result,
    checks,
    resultSubject,
    "externalIo",
    "no_external_io",
  );
  addBooleanFalseResultCheck(
    result,
    checks,
    resultSubject,
    "networkCalled",
    "no_network",
  );
  addBooleanTrueResultCheck(
    result,
    checks,
    resultSubject,
    "requiresPolicy",
    "policy_required",
  );
  addBooleanTrueResultCheck(
    result,
    checks,
    resultSubject,
    "requiresRedaction",
    "redaction_required",
  );
  addBooleanFalseResultCheck(
    result,
    checks,
    resultSubject,
    "rawPromptIncluded",
    "no_raw_prompt",
  );
  addBooleanFalseResultCheck(
    result,
    checks,
    resultSubject,
    "fullContextIncluded",
    "no_full_context",
  );
  addBooleanFalseResultCheck(
    result,
    checks,
    resultSubject,
    "credentialMaterialIncluded",
    "no_credential_material",
  );
  addBooleanFalseResultCheck(
    result,
    checks,
    resultSubject,
    "bearerMaterialIncluded",
    "no_bearer_material",
  );

  pushComplianceCheck(
    checks,
    "adapter_result",
    resultSubject,
    "mock_disabled_noop_or_synthetic_only",
    isAllowedComplianceMode(result.adapterMode),
    "adapter result must declare disabled, mock, noop, or synthetic adapterMode",
  );
}

function addAdapterSourceComplianceChecks(
  source: ModelProviderAdapterComplianceSource,
  checks: ModelProviderAdapterComplianceCheck[],
): void {
  for (const { requirement, name, pattern } of forbiddenAdapterSourcePatterns) {
    pushComplianceCheck(
      checks,
      "source",
      source.label,
      requirement,
      !pattern.test(source.text),
      `source must not contain ${name}`,
    );
  }
}

function readComplianceProviderId(result: Record<string, unknown>): string {
  return isNonEmptyString(result.providerId)
    ? result.providerId
    : "unknown-provider";
}

function addBooleanFalseResultCheck(
  result: Record<string, unknown>,
  checks: ModelProviderAdapterComplianceCheck[],
  subject: string,
  field: string,
  requirement: string,
): void {
  pushComplianceCheck(
    checks,
    "adapter_result",
    subject,
    requirement,
    result[field] === false,
    `adapter result ${field} must be false`,
  );
}

function addBooleanTrueResultCheck(
  result: Record<string, unknown>,
  checks: ModelProviderAdapterComplianceCheck[],
  subject: string,
  field: string,
  requirement: string,
): void {
  pushComplianceCheck(
    checks,
    "adapter_result",
    subject,
    requirement,
    result[field] === true,
    `adapter result ${field} must be true`,
  );
}

function pushComplianceCheck(
  checks: ModelProviderAdapterComplianceCheck[],
  scope: ModelProviderAdapterComplianceCheck["scope"],
  subject: string,
  requirement: string,
  passed: boolean,
  message: string,
): void {
  checks.push({
    scope,
    subject,
    requirement,
    passed,
    message,
  });
}

function isAllowedComplianceMode(
  value: unknown,
): value is ModelProviderAdapterComplianceMode {
  return modelProviderAdapterComplianceModes.includes(
    value as ModelProviderAdapterComplianceMode,
  );
}

export function createModelRequestFromPipeline(
  input: unknown,
): ModelRequestPipelineResult {
  try {
    rejectForbiddenRawFields(input);

    if (!isRecord(input)) {
      return pipelineFailure("malformed_pipeline_input", "blocked", []);
    }

    requireOnlyKeys(input, pipelineInputKeys, "Model request pipeline input");

    const id = readNonEmptyString(input, "id", "Model request pipeline input");
    const requestedAt = readNonEmptyString(
      input,
      "requestedAt",
      "Model request pipeline input",
    );
    const purpose = readNonEmptyString(
      input,
      "purpose",
      "Model request pipeline input",
    );
    const scope = readNonEmptyString(
      input,
      "scope",
      "Model request pipeline input",
    );
    const sensitivity = readSensitivity(input.sensitivity);
    const dataBoundary = readDataBoundary(input.dataBoundary);
    const retention = readRetention(input.retention);
    const minimizedInput = readMinimizedModelContextSummary(
      input.minimizedInput,
    );
    const redaction =
      input.redaction === undefined
        ? createModelRedactionMetadata()
        : readRedactionMetadata(input.redaction);
    const policyDecision = readPipelinePolicyDecision(input.policyDecision);
    const permissionGrants = readPermissionGrantList(input.permissionGrants);
    const protectedSignals = deriveProtectionSignals(
      minimizedInput,
      {
        sensitivity,
        dataBoundary,
        retention,
      },
      readAdditionalProtectionSignals(input.additionalProtectionSignals),
    );

    if (
      dataSensitivityRank[minimizedInput.sensitivity] >
      dataSensitivityRank[sensitivity]
    ) {
      return pipelineFailure(
        "input_sensitivity_exceeds_request",
        "blocked",
        protectedSignals,
      );
    }

    if (
      policyDecision?.outcome === undefined ||
      policyDecision.evaluatedAt === undefined
    ) {
      return pipelineFailure(
        "missing_policy_decision",
        "blocked",
        protectedSignals,
      );
    }

    if (policyDecision.outcome !== "allowed") {
      return pipelineFailure(
        "policy_outcome_not_allowed",
        policyDecision.outcome === "requires_confirmation"
          ? "requires_confirmation"
          : "blocked",
        protectedSignals,
      );
    }

    const permissionReferences = activePermissionReferences(
      permissionGrants,
      {
        id,
        scope,
        purpose,
        requestedAt,
        sensitivity,
        dataBoundary,
        retention,
      },
      policyDecision.evaluatedAt,
    );

    if (permissionReferences.length === 0) {
      return pipelineFailure(
        "no_active_matching_permission_grant",
        "blocked",
        protectedSignals,
      );
    }

    if (protectedSignals.length > 0) {
      return pipelineFailure(
        "protected_boundary_requires_confirmation_or_blocked",
        "requires_confirmation",
        protectedSignals,
      );
    }

    const request = createModelRequest({
      id,
      requestedAt,
      purpose,
      scope,
      sensitivity,
      dataBoundary,
      retention,
      permissionReferences,
      policyEvaluationRequired: true,
      policy: {
        evaluationRequired: true,
        bypassAllowed: false,
        outcome: "allowed",
        ...(policyDecision.decisionId === undefined
          ? {}
          : { decisionId: policyDecision.decisionId }),
        evaluatedAt: policyDecision.evaluatedAt,
        ...(policyDecision.reason === undefined
          ? {}
          : { reason: policyDecision.reason }),
        constraints: [
          ...policyDecision.constraints,
          "redacted-minimized-context-summary-only",
          "model-request-contract-only",
          "no-provider-invocation",
        ],
      },
      redaction,
      inputSummary: createModelInputSummary({
        fieldCount: minimizedInput.fieldCount,
        ...(minimizedInput.itemCount === undefined
          ? {}
          : { itemCount: minimizedInput.itemCount }),
        ...(minimizedInput.byteCount === undefined
          ? {}
          : { byteCount: minimizedInput.byteCount }),
      }),
    });

    return {
      ok: true,
      status: "created",
      reason: "model_request_created",
      request,
      protectedSignals,
      ...noInvocationBoundary,
    };
  } catch (error) {
    return pipelineFailure(
      error instanceof TypeError &&
        /forbidden raw field/.test(error.message)
        ? "forbidden_raw_input_field"
        : "malformed_pipeline_input",
      "blocked",
      [],
    );
  }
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

function readMinimizedModelContextSummary(
  value: unknown,
): MinimizedModelContextSummary {
  if (!isRecord(value)) {
    throw new TypeError(
      "Model request pipeline minimizedInput must be an object.",
    );
  }

  requireOnlyKeys(value, minimizedInputKeys, "Model request pipeline minimizedInput");

  if (value.kind !== "minimized_context_summary") {
    throw new TypeError(
      "Model request pipeline minimizedInput.kind must be minimized_context_summary.",
    );
  }

  if (value.redacted !== true) {
    throw new TypeError(
      "Model request pipeline minimizedInput.redacted must be true.",
    );
  }

  if (value.containsRawSensitiveInput !== false) {
    throw new TypeError(
      "Model request pipeline minimizedInput must not contain raw sensitive input.",
    );
  }

  return {
    kind: "minimized_context_summary",
    fieldCount: readCount(value, "fieldCount", true),
    ...readOptionalCount(value, "itemCount"),
    ...readOptionalCount(value, "byteCount"),
    redacted: true,
    containsRawSensitiveInput: false,
    sensitivity: readSensitivity(value.sensitivity),
    dataBoundary: readDataBoundary(value.dataBoundary),
    retention: readRetention(value.retention),
  };
}

function readPipelinePolicyDecision(
  value: unknown,
): (ModelRequestPipelinePolicyDecision & {
  readonly constraints: readonly string[];
}) | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (!isRecord(value)) {
    throw new TypeError(
      "Model request pipeline policyDecision must be an object.",
    );
  }

  requireOnlyKeys(
    value,
    pipelinePolicyDecisionKeys,
    "Model request pipeline policyDecision",
  );

  const outcome = readOptionalPolicyOutcome(value.outcome);
  const decisionId = readOptionalNonEmptyString(
    value,
    "decisionId",
    "Model request pipeline policyDecision",
  );
  const evaluatedAt = readOptionalNonEmptyString(
    value,
    "evaluatedAt",
    "Model request pipeline policyDecision",
  );
  const reason = readOptionalNonEmptyString(
    value,
    "reason",
    "Model request pipeline policyDecision",
  );
  const constraints =
    value.constraints === undefined
      ? []
      : readStringArray(
          value.constraints,
          "Model request pipeline policyDecision.constraints",
        );

  return {
    ...(outcome === undefined ? {} : { outcome }),
    ...(decisionId === undefined ? {} : { decisionId }),
    ...(evaluatedAt === undefined ? {} : { evaluatedAt }),
    ...(reason === undefined ? {} : { reason }),
    constraints,
  };
}

function readPermissionGrantList(value: unknown): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new TypeError(
      "Model request pipeline permissionGrants must be an array.",
    );
  }

  return value;
}

function readAdditionalProtectionSignals(
  value: unknown,
): readonly ModelRequestProtectionSignal[] {
  if (value === undefined) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new TypeError(
      "Model request pipeline additionalProtectionSignals must be an array.",
    );
  }

  return value.map((item, index) => {
    if (!isModelRequestProtectionSignal(item)) {
      throw new TypeError(
        `Model request pipeline additionalProtectionSignals[${index}] must be known.`,
      );
    }

    return item;
  });
}

function isModelRequestProtectionSignal(
  value: unknown,
): value is ModelRequestProtectionSignal {
  return (
    value === "external" ||
    value === "high_sensitivity" ||
    value === "retained" ||
    value === "cross_boundary" ||
    value === "privacy_sensitive" ||
    value === "credential_adjacent" ||
    value === "provider_state_change"
  );
}

function deriveProtectionSignals(
  minimizedInput: MinimizedModelContextSummary,
  request: Pick<
    ModelRequest,
    "sensitivity" | "dataBoundary" | "retention"
  >,
  additionalSignals: readonly ModelRequestProtectionSignal[],
): readonly ModelRequestProtectionSignal[] {
  const signals: ModelRequestProtectionSignal[] = [];

  if (
    minimizedInput.dataBoundary === "external" ||
    request.dataBoundary === "external"
  ) {
    signals.push("external");
  }

  if (
    minimizedInput.sensitivity === "highly_sensitive" ||
    request.sensitivity === "highly_sensitive"
  ) {
    signals.push("high_sensitivity");
  }

  if (
    minimizedInput.dataBoundary === "local_persistent" ||
    request.dataBoundary === "local_persistent" ||
    minimizedInput.retention === "expires_at" ||
    request.retention === "expires_at"
  ) {
    signals.push("retained");
  }

  if (minimizedInput.dataBoundary !== request.dataBoundary) {
    signals.push("cross_boundary");
  }

  return [...new Set([...signals, ...additionalSignals])];
}

function activePermissionReferences(
  grants: readonly unknown[],
  request: {
    readonly id: string;
    readonly scope: string;
    readonly purpose: string;
    readonly requestedAt: string;
    readonly sensitivity: DataSensitivity;
    readonly dataBoundary: DataBoundary;
    readonly retention: PermissionRetention;
  },
  evaluatedAt: string,
): readonly ModelPermissionReference[] {
  const references: ModelPermissionReference[] = [];
  const seen = new Set<string>();
  const permissionRequest = {
    state: "requested" as const,
    id: request.id,
    scope: request.scope,
    purpose: request.purpose,
    requestedAt: request.requestedAt,
    maxSensitivity: request.sensitivity,
    dataBoundary: request.dataBoundary,
    retention: request.retention,
  };

  for (const grant of grants) {
    if (
      !isPermissionGrantActiveForRequest(
        grant,
        permissionRequest,
        evaluatedAt,
      ) ||
      !isRecord(grant) ||
      !isNonEmptyString(grant.id) ||
      seen.has(grant.id)
    ) {
      continue;
    }

    seen.add(grant.id);
    references.push({
      permissionGrantId: grant.id,
      scope: request.scope,
      purpose: request.purpose,
    });
  }

  return references;
}

const noInvocationBoundary = {
  modelInvocationPerformed: false,
  providerInvoked: false,
  externalIo: false,
  networkCalled: false,
  persisted: false,
  actionExecuted: false,
  performedEffects: [],
} as const;

function pipelineFailure(
  reason: ModelRequestPipelineFailureReason,
  status: ModelRequestPipelineFailClosedStatus,
  protectedSignals: readonly ModelRequestProtectionSignal[],
): ModelRequestPipelineResult {
  return {
    ok: false,
    status,
    reason,
    request: null,
    protectedSignals,
    ...noInvocationBoundary,
  };
}

export class NoopModelProvider implements ModelProvider {
  readonly providerId: string;
  readonly mode = "noop" as const;

  constructor(providerId = "noop-model-provider") {
    this.providerId = providerId;
  }

  getProviderManifest(): ModelProviderAdapterManifest {
    return createModelProviderAdapterManifest(
      modelProviderAdapterManifestInput({
        providerId: this.providerId,
        mode: "unavailable",
        dataBoundary: "local_ephemeral",
        retention: "session",
      }),
    );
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

  getProviderManifest(): ModelProviderAdapterManifest {
    return createModelProviderAdapterManifest(
      modelProviderAdapterManifestInput({
        providerId: this.providerId,
        mode: "mock_only",
        dataBoundary: "local_ephemeral",
        retention: "session",
      }),
    );
  }

  async generate(request: ModelRequest): Promise<ModelResponse> {
    const normalized = normalizeModelRequest(request);
    const evaluation = evaluateModelProviderAdapterForMockOnlyRequest(
      this.getProviderManifest(),
      normalized,
    );

    if (!evaluation.canAcceptMockOnlyRequest) {
      throw new TypeError(
        `Mock model provider cannot accept request: ${evaluation.reason}.`,
      );
    }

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
      networkCalled: false,
      retainsInput: false,
      acceptsRawPrompt: false,
      acceptsFullContext: false,
      acceptsCredentialMaterial: false,
      acceptsBearerMaterial: false,
    },
    modelInvocationPerformed: false,
    externalIo: false,
    networkCalled: false,
    acceptsRawPrompt: false,
    acceptsFullContext: false,
    acceptsCredentialMaterial: false,
    acceptsBearerMaterial: false,
  };
}

function modelProviderAdapterManifestInput(input: {
  readonly providerId: string;
  readonly mode: ModelProviderAdapterMode;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
}): ModelProviderAdapterManifest {
  return {
    providerId: input.providerId,
    mode: input.mode,
    dataBoundary: input.dataBoundary,
    retention: input.retention,
    requiresPolicy: true,
    requiresRedaction: true,
    modelInvocationPerformed: false,
    externalIo: false,
    networkCalled: false,
    acceptsRawPrompt: false,
    acceptsFullContext: false,
    acceptsCredentialMaterial: false,
    acceptsBearerMaterial: false,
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

function readAdapterMode(value: unknown): ModelProviderAdapterMode {
  if (!modelProviderAdapterModes.includes(value as ModelProviderAdapterMode)) {
    throw new TypeError(
      "Model provider adapter manifest mode must be unavailable, mock_only, policy_required, blocked, paused, or revoked.",
    );
  }

  return value as ModelProviderAdapterMode;
}

function readManifestDataBoundary(value: unknown): DataBoundary {
  if (!dataBoundaries.includes(value as DataBoundary)) {
    throw new TypeError(
      "Model provider adapter manifest dataBoundary must be a known data boundary.",
    );
  }

  return value as DataBoundary;
}

function readManifestRetention(value: unknown): PermissionRetention {
  if (!permissionRetentions.includes(value as PermissionRetention)) {
    throw new TypeError(
      "Model provider adapter manifest retention must be a known retention value.",
    );
  }

  return value as PermissionRetention;
}

function blockedReasonForAdapterMode(
  mode: ModelProviderAdapterMode,
): Exclude<
  ModelProviderAdapterEvaluationReason,
  "mock_only_request_accepted"
> | undefined {
  switch (mode) {
    case "mock_only":
      return undefined;
    case "unavailable":
      return "provider_unavailable";
    case "policy_required":
      return "provider_policy_required";
    case "blocked":
      return "provider_blocked";
    case "paused":
      return "provider_paused";
    case "revoked":
      return "provider_revoked";
  }
}

function blockedModelProviderAdapterEvaluation(
  providerId: string,
  mode: ModelProviderAdapterMode,
  reason: Exclude<
    ModelProviderAdapterEvaluationReason,
    "mock_only_request_accepted"
  >,
  diagnostics: readonly string[],
): ModelProviderAdapterEvaluation {
  return {
    kind: "model_provider_adapter_evaluation",
    status: "blocked",
    reason,
    providerId,
    mode,
    canAcceptMockOnlyRequest: false,
    canPerformRealInvocation: false,
    realInvocationAvailable: false,
    modelInvocationPerformed: false,
    externalIo: false,
    networkCalled: false,
    acceptsRawPrompt: false,
    acceptsFullContext: false,
    acceptsCredentialMaterial: false,
    acceptsBearerMaterial: false,
    requiresPolicy: true,
    requiresRedaction: true,
    constraints: [...failClosedProviderConstraints],
    diagnostics: [...diagnostics],
  };
}

function readErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "unknown model provider error";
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

function rejectForbiddenRawFields(
  value: unknown,
  label = "Model request",
): void {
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
          `${label} contains forbidden raw field ${path}.${key}.`,
        );
      }

      visit(nested, `${path}.${key}`);
    }
  };

  visit(value, "$");
}

function isForbiddenRawFieldName(key: string): boolean {
  const normalized = normalizeFieldName(key);

  if (safeSensitiveMetadataFieldNames.has(normalized)) {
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
