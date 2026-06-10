import {
  dataBoundaries,
  dataSensitivities,
  evaluatePermissionGrantForRequest,
  permissionRetentions,
  policyOutcomes,
} from "@vigilith/permissions";
import type {
  DataBoundary,
  DataSensitivity,
  PermissionGrantEvaluationReason,
  PermissionGrantRecord,
  PermissionRetention,
  PermissionRequest,
  PolicyOutcome,
} from "@vigilith/permissions";

import type { Identifier, IsoTimestamp } from "./primitives.js";

export const secretReferenceKinds = [
  "api_key",
  "secret",
  "credential",
] as const;

export type SecretReferenceKind = (typeof secretReferenceKinds)[number];

export const secretAccessScopes = [
  "api_token:read",
  "api_token:use",
] as const;

export type SecretAccessScope = (typeof secretAccessScopes)[number];

export interface SecretReference {
  readonly kind: "secret_reference";
  readonly id: Identifier;
  readonly secretKind: SecretReferenceKind;
  readonly opaque: true;
  readonly rawSecretIncluded: false;
  readonly secretMaterialReturned: false;
}

export interface CredentialBoundary {
  readonly kind: "credential_boundary";
  readonly opaqueReferencesOnly: true;
  readonly permissionGrantRequired: true;
  readonly policyEvaluationRequired: true;
  readonly auditMetadataRequired: true;
  readonly ambientContextRead: false;
  readonly environmentRead: false;
  readonly fileRead: false;
  readonly osKeychainRead: false;
  readonly logsRead: false;
  readonly modelPromptRead: false;
  readonly memoryRawContentRead: false;
  readonly secretStoreConnected: false;
  readonly secretStored: false;
  readonly networkAccess: false;
  readonly rawSecretIncluded: false;
  readonly secretMaterialReturned: false;
}

export interface SecretAccessPolicyEvaluation {
  readonly evaluationRequired: true;
  readonly bypassAllowed: false;
  readonly outcome: PolicyOutcome;
  readonly decisionId: Identifier;
  readonly evaluatedAt: IsoTimestamp;
  readonly reason: string;
  readonly constraints: readonly string[];
}

export interface SecretAccessAuditMetadata {
  readonly auditEventId: Identifier;
  readonly recordedAt: IsoTimestamp;
  readonly summary: string;
  readonly sensitiveDetailsRedacted: true;
  readonly rawSecretIncluded: false;
  readonly secretMaterialReturned: false;
}

export interface SecretAccessRequest {
  readonly kind: "secret_access_request";
  readonly id: Identifier;
  readonly requestedAt: IsoTimestamp;
  readonly purpose: string;
  readonly scope: SecretAccessScope;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly secretReference: SecretReference;
  readonly credentialBoundary: CredentialBoundary;
  readonly permissionGrant: PermissionGrantRecord;
  readonly policy: SecretAccessPolicyEvaluation;
  readonly audit: SecretAccessAuditMetadata;
}

export type SecretAccessBlockReason =
  | "forbidden_raw_secret_material"
  | "invalid_secret_access_request"
  | "invalid_secret_reference"
  | "invalid_credential_boundary"
  | "missing_permission_grant"
  | "invalid_permission_grant"
  | "permission_grant_expired"
  | "permission_grant_revoked"
  | "permission_grant_not_yet_active"
  | "permission_scope_mismatch"
  | "permission_purpose_mismatch"
  | "permission_sensitivity_mismatch"
  | "permission_data_boundary_mismatch"
  | "permission_retention_mismatch"
  | "missing_policy_evaluation"
  | "invalid_policy_evaluation"
  | "policy_bypass_attempt"
  | "policy_evaluation_stale"
  | "policy_evaluation_not_allowed"
  | "missing_audit_metadata"
  | "invalid_audit_metadata";

export type SecretAccessDecisionReason =
  | "secret_access_allowed"
  | SecretAccessBlockReason;

export interface SecretAccessDecision {
  readonly kind: "secret_access_decision";
  readonly requestId: Identifier;
  readonly evaluatedAt: IsoTimestamp;
  readonly outcome: "allowed" | "blocked";
  readonly reason: SecretAccessDecisionReason;
  readonly secretReference?: SecretReference;
  readonly permissionGrantId?: Identifier;
  readonly policyDecisionId?: Identifier;
  readonly auditEventId?: Identifier;
  readonly constraints: readonly string[];
  readonly rawSecretIncluded: false;
  readonly secretMaterialReturned: false;
  readonly ambientContextRead: false;
  readonly environmentRead: false;
  readonly fileRead: false;
  readonly osKeychainRead: false;
  readonly logsRead: false;
  readonly modelPromptRead: false;
  readonly memoryRawContentRead: false;
  readonly secretStoreConnected: false;
  readonly secretStored: false;
  readonly networkAccess: false;
}

export const defaultCredentialBoundary = {
  kind: "credential_boundary",
  opaqueReferencesOnly: true,
  permissionGrantRequired: true,
  policyEvaluationRequired: true,
  auditMetadataRequired: true,
  ambientContextRead: false,
  environmentRead: false,
  fileRead: false,
  osKeychainRead: false,
  logsRead: false,
  modelPromptRead: false,
  memoryRawContentRead: false,
  secretStoreConnected: false,
  secretStored: false,
  networkAccess: false,
  rawSecretIncluded: false,
  secretMaterialReturned: false,
} as const satisfies CredentialBoundary;

export const secretAccessBoundaryConstraints = [
  "opaque_secret_reference_only",
  "permission_grant_required",
  "policy_evaluation_required",
  "audit_metadata_required",
  "no_ambient_context_secret_read",
  "no_environment_secret_read",
  "no_file_secret_read",
  "no_os_keychain_secret_read",
  "no_log_secret_read",
  "no_model_prompt_secret_read",
  "no_memory_raw_content_secret_read",
  "no_secret_store_connection",
  "no_secret_persistence",
  "no_network_access",
  "no_raw_secret_return",
] as const;

const requestKeys = [
  "kind",
  "id",
  "requestedAt",
  "purpose",
  "scope",
  "sensitivity",
  "dataBoundary",
  "retention",
  "secretReference",
  "credentialBoundary",
  "permissionGrant",
  "policy",
  "audit",
] as const;

const secretReferenceKeys = [
  "kind",
  "id",
  "secretKind",
  "opaque",
  "rawSecretIncluded",
  "secretMaterialReturned",
] as const;

const credentialBoundaryKeys = [
  "kind",
  "opaqueReferencesOnly",
  "permissionGrantRequired",
  "policyEvaluationRequired",
  "auditMetadataRequired",
  "ambientContextRead",
  "environmentRead",
  "fileRead",
  "osKeychainRead",
  "logsRead",
  "modelPromptRead",
  "memoryRawContentRead",
  "secretStoreConnected",
  "secretStored",
  "networkAccess",
  "rawSecretIncluded",
  "secretMaterialReturned",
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

const auditKeys = [
  "auditEventId",
  "recordedAt",
  "summary",
  "sensitiveDetailsRedacted",
  "rawSecretIncluded",
  "secretMaterialReturned",
] as const;

const forbiddenRawSecretMaterialFieldNames = new Set([
  "value",
  "rawvalue",
  "rawsecret",
  "rawsecretvalue",
  "secretvalue",
  "credential",
  "credentials",
  "credentialvalue",
  "password",
  "passphrase",
  "apikey",
  "apiaccesskey",
  "token",
  "tokenvalue",
  "accesstoken",
  "bearertoken",
  "authorization",
  "authorizationheader",
  "env",
  "processenv",
]);

export function createCredentialBoundary(): CredentialBoundary {
  return { ...defaultCredentialBoundary };
}

export function createSecretReference(input: unknown): SecretReference {
  const reference = readSecretReference(input);

  if (reference === undefined) {
    throw new TypeError(
      "Secret reference must be an opaque metadata reference with no raw secret material.",
    );
  }

  return reference;
}

export function evaluateSecretAccessRequest(
  input: unknown,
): SecretAccessDecision {
  const forbiddenField = findForbiddenRawSecretMaterialField(input);

  if (forbiddenField !== undefined) {
    return blockedDecision({
      reason: "forbidden_raw_secret_material",
      constraints: [`forbidden_raw_secret_field:${forbiddenField}`],
    });
  }

  if (!isRecord(input) || !hasOnlyKeys(input, requestKeys)) {
    return blockedDecision({ reason: "invalid_secret_access_request" });
  }

  const requestId = readNonEmptyString(input.id);
  const requestedAt = readTimestamp(input.requestedAt);
  const purpose = readNonEmptyString(input.purpose);
  const scope = readSecretAccessScope(input.scope);
  const sensitivity = readSensitivity(input.sensitivity);
  const dataBoundary = readDataBoundary(input.dataBoundary);
  const retention = readRetention(input.retention);

  if (
    input.kind !== "secret_access_request" ||
    requestId === undefined ||
    requestedAt === undefined ||
    purpose === undefined ||
    scope === undefined ||
    sensitivity === undefined ||
    dataBoundary === undefined ||
    retention === undefined
  ) {
    return blockedDecision({
      reason: "invalid_secret_access_request",
      ...(requestId === undefined ? {} : { requestId }),
      ...(requestedAt === undefined ? {} : { evaluatedAt: requestedAt }),
    });
  }

  const secretReference = readSecretReference(input.secretReference);
  if (secretReference === undefined) {
    return blockedDecision({
      reason: "invalid_secret_reference",
      requestId,
      evaluatedAt: requestedAt,
    });
  }

  const credentialBoundary = readCredentialBoundary(input.credentialBoundary);
  if (credentialBoundary === undefined) {
    return blockedDecision({
      reason: "invalid_credential_boundary",
      requestId,
      evaluatedAt: requestedAt,
      secretReference,
    });
  }

  if (
    isRecord(input.policy) &&
    input.policy.bypassAllowed !== undefined &&
    input.policy.bypassAllowed !== false
  ) {
    const policyDecisionId = readNonEmptyString(input.policy.decisionId);

    return blockedDecision({
      reason: "policy_bypass_attempt",
      requestId,
      evaluatedAt: readTimestamp(input.policy.evaluatedAt) ?? requestedAt,
      secretReference,
      ...(policyDecisionId === undefined ? {} : { policyDecisionId }),
      constraints: readStringArray(input.policy.constraints) ?? [],
    });
  }

  const policy = readPolicyEvaluation(input.policy);
  if (policy === undefined) {
    return blockedDecision({
      reason:
        input.policy === undefined
          ? "missing_policy_evaluation"
          : "invalid_policy_evaluation",
      requestId,
      evaluatedAt: requestedAt,
      secretReference,
    });
  }

  if (policy.bypassAllowed !== false) {
    return blockedDecision({
      reason: "policy_bypass_attempt",
      requestId,
      evaluatedAt: policy.evaluatedAt,
      secretReference,
      policyDecisionId: policy.decisionId,
      constraints: policy.constraints,
    });
  }

  if (Date.parse(policy.evaluatedAt) < Date.parse(requestedAt)) {
    return blockedDecision({
      reason: "policy_evaluation_stale",
      requestId,
      evaluatedAt: policy.evaluatedAt,
      secretReference,
      policyDecisionId: policy.decisionId,
      constraints: policy.constraints,
    });
  }

  const audit = readAuditMetadata(input.audit);
  if (audit === undefined) {
    return blockedDecision({
      reason:
        input.audit === undefined
          ? "missing_audit_metadata"
          : "invalid_audit_metadata",
      requestId,
      evaluatedAt: policy.evaluatedAt,
      secretReference,
      policyDecisionId: policy.decisionId,
      constraints: policy.constraints,
    });
  }

  if (policy.outcome !== "allowed") {
    return blockedDecision({
      reason: "policy_evaluation_not_allowed",
      requestId,
      evaluatedAt: policy.evaluatedAt,
      secretReference,
      policyDecisionId: policy.decisionId,
      auditEventId: audit.auditEventId,
      constraints: policy.constraints,
    });
  }

  if (input.permissionGrant === undefined || input.permissionGrant === null) {
    return blockedDecision({
      reason: "missing_permission_grant",
      requestId,
      evaluatedAt: policy.evaluatedAt,
      secretReference,
      policyDecisionId: policy.decisionId,
      auditEventId: audit.auditEventId,
      constraints: policy.constraints,
    });
  }

  const permissionRequest = createPermissionRequestView({
    requestId,
    requestedAt,
    purpose,
    scope,
    sensitivity,
    dataBoundary,
    retention,
  });
  const grantEvaluation = evaluatePermissionGrantForRequest(
    input.permissionGrant,
    permissionRequest,
    policy.evaluatedAt,
  );

  if (!grantEvaluation.active) {
    return blockedDecision({
      reason: mapPermissionGrantReason(grantEvaluation.reason),
      requestId,
      evaluatedAt: policy.evaluatedAt,
      secretReference,
      policyDecisionId: policy.decisionId,
      auditEventId: audit.auditEventId,
      constraints: policy.constraints,
    });
  }

  const permissionGrant = input.permissionGrant as PermissionGrantRecord;

  return {
    ...decisionSafetyFlags(),
    kind: "secret_access_decision",
    requestId,
    evaluatedAt: policy.evaluatedAt,
    outcome: "allowed",
    reason: "secret_access_allowed",
    secretReference,
    permissionGrantId: permissionGrant.id,
    policyDecisionId: policy.decisionId,
    auditEventId: audit.auditEventId,
    constraints: mergeConstraints(policy.constraints),
  };
}

function createPermissionRequestView(input: {
  readonly requestId: Identifier;
  readonly requestedAt: IsoTimestamp;
  readonly purpose: string;
  readonly scope: SecretAccessScope;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
}): PermissionRequest {
  return {
    state: "requested",
    id: input.requestId,
    scope: input.scope,
    purpose: input.purpose,
    requestedAt: input.requestedAt,
    maxSensitivity: input.sensitivity,
    dataBoundary: input.dataBoundary,
    retention: input.retention,
  };
}

function blockedDecision(input: {
  readonly reason: SecretAccessBlockReason;
  readonly requestId?: Identifier;
  readonly evaluatedAt?: IsoTimestamp;
  readonly secretReference?: SecretReference;
  readonly policyDecisionId?: Identifier;
  readonly auditEventId?: Identifier;
  readonly constraints?: readonly string[];
}): SecretAccessDecision {
  return {
    ...decisionSafetyFlags(),
    kind: "secret_access_decision",
    requestId: input.requestId ?? "unknown",
    evaluatedAt: input.evaluatedAt ?? "",
    outcome: "blocked",
    reason: input.reason,
    ...(input.secretReference === undefined
      ? {}
      : { secretReference: input.secretReference }),
    ...(input.policyDecisionId === undefined
      ? {}
      : { policyDecisionId: input.policyDecisionId }),
    ...(input.auditEventId === undefined
      ? {}
      : { auditEventId: input.auditEventId }),
    constraints: mergeConstraints(input.constraints ?? []),
  };
}

function decisionSafetyFlags(): Pick<
  SecretAccessDecision,
  | "rawSecretIncluded"
  | "secretMaterialReturned"
  | "ambientContextRead"
  | "environmentRead"
  | "fileRead"
  | "osKeychainRead"
  | "logsRead"
  | "modelPromptRead"
  | "memoryRawContentRead"
  | "secretStoreConnected"
  | "secretStored"
  | "networkAccess"
> {
  return {
    rawSecretIncluded: false,
    secretMaterialReturned: false,
    ambientContextRead: false,
    environmentRead: false,
    fileRead: false,
    osKeychainRead: false,
    logsRead: false,
    modelPromptRead: false,
    memoryRawContentRead: false,
    secretStoreConnected: false,
    secretStored: false,
    networkAccess: false,
  };
}

function readSecretReference(value: unknown): SecretReference | undefined {
  if (!isRecord(value) || !hasOnlyKeys(value, secretReferenceKeys)) {
    return undefined;
  }

  const id = readNonEmptyString(value.id);
  const secretKind = readSecretReferenceKind(value.secretKind);

  if (
    value.kind !== "secret_reference" ||
    id === undefined ||
    secretKind === undefined ||
    value.opaque !== true ||
    value.rawSecretIncluded !== false ||
    value.secretMaterialReturned !== false
  ) {
    return undefined;
  }

  return {
    kind: "secret_reference",
    id,
    secretKind,
    opaque: true,
    rawSecretIncluded: false,
    secretMaterialReturned: false,
  };
}

function readCredentialBoundary(
  value: unknown,
): CredentialBoundary | undefined {
  if (!isRecord(value) || !hasOnlyKeys(value, credentialBoundaryKeys)) {
    return undefined;
  }

  const boundary = value as Partial<CredentialBoundary>;

  if (
    boundary.kind !== "credential_boundary" ||
    boundary.opaqueReferencesOnly !== true ||
    boundary.permissionGrantRequired !== true ||
    boundary.policyEvaluationRequired !== true ||
    boundary.auditMetadataRequired !== true ||
    boundary.ambientContextRead !== false ||
    boundary.environmentRead !== false ||
    boundary.fileRead !== false ||
    boundary.osKeychainRead !== false ||
    boundary.logsRead !== false ||
    boundary.modelPromptRead !== false ||
    boundary.memoryRawContentRead !== false ||
    boundary.secretStoreConnected !== false ||
    boundary.secretStored !== false ||
    boundary.networkAccess !== false ||
    boundary.rawSecretIncluded !== false ||
    boundary.secretMaterialReturned !== false
  ) {
    return undefined;
  }

  return createCredentialBoundary();
}

function readPolicyEvaluation(
  value: unknown,
): SecretAccessPolicyEvaluation | undefined {
  if (!isRecord(value) || !hasOnlyKeys(value, policyKeys)) {
    return undefined;
  }

  const outcome = readPolicyOutcome(value.outcome);
  const decisionId = readNonEmptyString(value.decisionId);
  const evaluatedAt = readTimestamp(value.evaluatedAt);
  const reason = readNonEmptyString(value.reason);
  const constraints = readStringArray(value.constraints);

  if (
    value.evaluationRequired !== true ||
    value.bypassAllowed !== false ||
    outcome === undefined ||
    decisionId === undefined ||
    evaluatedAt === undefined ||
    reason === undefined ||
    constraints === undefined
  ) {
    return undefined;
  }

  return {
    evaluationRequired: true,
    bypassAllowed: false,
    outcome,
    decisionId,
    evaluatedAt,
    reason,
    constraints,
  };
}

function readAuditMetadata(
  value: unknown,
): SecretAccessAuditMetadata | undefined {
  if (!isRecord(value) || !hasOnlyKeys(value, auditKeys)) {
    return undefined;
  }

  const auditEventId = readNonEmptyString(value.auditEventId);
  const recordedAt = readTimestamp(value.recordedAt);
  const summary = readNonEmptyString(value.summary);

  if (
    auditEventId === undefined ||
    recordedAt === undefined ||
    summary === undefined ||
    value.sensitiveDetailsRedacted !== true ||
    value.rawSecretIncluded !== false ||
    value.secretMaterialReturned !== false
  ) {
    return undefined;
  }

  return {
    auditEventId,
    recordedAt,
    summary,
    sensitiveDetailsRedacted: true,
    rawSecretIncluded: false,
    secretMaterialReturned: false,
  };
}

function mapPermissionGrantReason(
  reason: PermissionGrantEvaluationReason,
): SecretAccessBlockReason {
  switch (reason) {
    case "grant_active":
      return "invalid_permission_grant";
    case "grant_expired":
      return "permission_grant_expired";
    case "grant_revoked":
      return "permission_grant_revoked";
    case "grant_not_yet_active":
      return "permission_grant_not_yet_active";
    case "invalid_grant":
      return "invalid_permission_grant";
    case "invalid_request":
      return "invalid_secret_access_request";
    case "purpose_mismatch":
      return "permission_purpose_mismatch";
    case "scope_mismatch":
      return "permission_scope_mismatch";
    case "sensitivity_mismatch":
      return "permission_sensitivity_mismatch";
    case "data_boundary_mismatch":
      return "permission_data_boundary_mismatch";
    case "retention_mismatch":
      return "permission_retention_mismatch";
  }
}

function mergeConstraints(
  constraints: readonly string[],
): readonly string[] {
  return [...new Set([...secretAccessBoundaryConstraints, ...constraints])];
}

function findForbiddenRawSecretMaterialField(
  value: unknown,
): string | undefined {
  const seen = new WeakSet<object>();

  const visit = (candidate: unknown, path: string): string | undefined => {
    if (typeof candidate !== "object" || candidate === null) {
      return undefined;
    }

    if (seen.has(candidate)) {
      return undefined;
    }

    seen.add(candidate);

    if (Array.isArray(candidate)) {
      for (const [index, item] of candidate.entries()) {
        const found = visit(item, `${path}[${index}]`);
        if (found !== undefined) {
          return found;
        }
      }
      return undefined;
    }

    for (const [key, nested] of Object.entries(candidate)) {
      if (forbiddenRawSecretMaterialFieldNames.has(normalizeFieldName(key))) {
        return `${path}.${key}`;
      }

      const found = visit(nested, `${path}.${key}`);
      if (found !== undefined) {
        return found;
      }
    }

    return undefined;
  };

  return visit(value, "$");
}

function normalizeFieldName(key: string): string {
  return key.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

function hasOnlyKeys(
  record: Record<string, unknown>,
  keys: readonly string[],
): boolean {
  return Object.keys(record).every((key) => keys.includes(key));
}

function readNonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0
    ? value
    : undefined;
}

function readTimestamp(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  return Number.isFinite(Date.parse(value)) ? value : undefined;
}

function readStringArray(value: unknown): readonly string[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const values = value.map(readNonEmptyString);
  return values.every((item): item is string => item !== undefined)
    ? values
    : undefined;
}

function readSecretReferenceKind(
  value: unknown,
): SecretReferenceKind | undefined {
  return secretReferenceKinds.includes(value as SecretReferenceKind)
    ? (value as SecretReferenceKind)
    : undefined;
}

function readSecretAccessScope(
  value: unknown,
): SecretAccessScope | undefined {
  return secretAccessScopes.includes(value as SecretAccessScope)
    ? (value as SecretAccessScope)
    : undefined;
}

function readSensitivity(value: unknown): DataSensitivity | undefined {
  return dataSensitivities.includes(value as DataSensitivity)
    ? (value as DataSensitivity)
    : undefined;
}

function readDataBoundary(value: unknown): DataBoundary | undefined {
  return dataBoundaries.includes(value as DataBoundary)
    ? (value as DataBoundary)
    : undefined;
}

function readRetention(value: unknown): PermissionRetention | undefined {
  return permissionRetentions.includes(value as PermissionRetention)
    ? (value as PermissionRetention)
    : undefined;
}

function readPolicyOutcome(value: unknown): PolicyOutcome | undefined {
  return policyOutcomes.includes(value as PolicyOutcome)
    ? (value as PolicyOutcome)
    : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
