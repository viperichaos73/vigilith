import {
  createCredentialBoundary,
  createSecretReference,
  evaluateSecretAccessRequest,
} from "@vigilith/core";
import type { SecretAccessDecision } from "@vigilith/core";
import {
  createModelProviderAdapterManifest,
  createModelRequestFromPipeline,
  evaluateModelProviderAdapterForMockOnlyRequest,
} from "@vigilith/model-provider";
import type {
  ModelProviderAdapterEvaluation,
  ModelProviderAdapterManifest,
  ModelProviderAdapterMode,
  ModelRequestPipelineResult,
} from "@vigilith/model-provider";
import { DefaultPolicyEngine } from "@vigilith/policy-engine";
import type {
  PermissionGrant,
  PolicyDecision,
  PolicyRuleSet,
} from "@vigilith/policy-engine";

export const syntheticModelApiReadinessRequestedAt =
  "2026-06-10T08:00:00.000Z";
export const syntheticModelApiReadinessEvaluatedAt =
  "2026-06-10T08:00:01.000Z";
export const syntheticModelApiReadinessGrantGrantedAt =
  "2026-06-10T07:55:00.000Z";
export const syntheticModelApiReadinessGrantExpiresAt =
  "2026-06-10T09:00:00.000Z";

const modelReadinessPurpose =
  "Prepare a redacted model API request for user-reviewed provider readiness.";
const credentialBoundaryPurpose =
  "Use an opaque provider credential reference for future mock-only adapter readiness.";

export type SyntheticModelApiReadinessScenario =
  | "ready"
  | "missing_grant"
  | "policy_blocked"
  | "requires_confirmation"
  | "raw_prompt"
  | "raw_secret"
  | "adapter_unavailable";

export type SyntheticModelApiReadinessStatus =
  | "ready_for_mock_only_adapter"
  | "blocked"
  | "requires_confirmation";

export type SyntheticModelApiReadinessFailureStage =
  | "policy"
  | "model_request_pipeline"
  | "credential_boundary"
  | "adapter_manifest";

export interface SyntheticModelApiReadinessInput {
  readonly scenario?: SyntheticModelApiReadinessScenario;
  readonly requestedAt?: string;
  readonly evaluatedAt?: string;
  readonly grantGrantedAt?: string;
  readonly grantExpiresAt?: string;
}

export interface SyntheticModelApiReadinessSafetySummary {
  readonly modelInvocationPerformed: false;
  readonly providerInvoked: false;
  readonly externalIo: false;
  readonly networkCalled: false;
  readonly persisted: false;
  readonly secretMaterialReturned: false;
  readonly rawSecretIncluded: false;
  readonly secretStoreConnected: false;
  readonly actionExecuted: false;
  readonly performedEffects: readonly [];
  readonly modelRequestCreated: boolean;
  readonly secretAccessAllowed: boolean;
  readonly adapterAccepted: boolean;
}

export interface SyntheticModelApiReadinessResult {
  readonly dataSource: "synthetic_metadata_only";
  readonly scenario: SyntheticModelApiReadinessScenario;
  readonly status: SyntheticModelApiReadinessStatus;
  readonly failureStage: SyntheticModelApiReadinessFailureStage | null;
  readonly readyForRealProviderInvocation: false;
  readonly modelPolicyDecision: PolicyDecision & { readonly decisionId: string };
  readonly modelPermissionGrants: readonly PermissionGrant[];
  readonly modelRequestPipeline: ModelRequestPipelineResult;
  readonly secretAccessDecision: SecretAccessDecision | null;
  readonly adapterManifest: ModelProviderAdapterManifest;
  readonly adapterEvaluation: ModelProviderAdapterEvaluation | null;
  readonly safety: SyntheticModelApiReadinessSafetySummary;
}

export async function runSyntheticModelApiReadiness(
  input: SyntheticModelApiReadinessInput = {},
): Promise<SyntheticModelApiReadinessResult> {
  const scenario = input.scenario ?? "ready";
  const requestedAt =
    input.requestedAt ?? syntheticModelApiReadinessRequestedAt;
  const evaluatedAt =
    input.evaluatedAt ?? syntheticModelApiReadinessEvaluatedAt;
  const grantGrantedAt =
    input.grantGrantedAt ?? syntheticModelApiReadinessGrantGrantedAt;
  const grantExpiresAt =
    input.grantExpiresAt ?? syntheticModelApiReadinessGrantExpiresAt;

  const modelPermissionGrants =
    scenario === "missing_grant"
      ? []
      : [
          createModelPermissionGrant({
            grantedAt: grantGrantedAt,
            expiresAt: grantExpiresAt,
          }),
        ];
  const policyDecision = await evaluateModelReadinessPolicy({
    scenario,
    requestedAt,
    evaluatedAt,
    permissionGrants: modelPermissionGrants,
  });

  const modelRequestPipeline = createModelRequestFromPipeline(
    createModelReadinessPipelineInput({
      scenario,
      requestedAt,
      modelPermissionGrants,
      policyDecision,
    }),
  );

  const secretAccessDecision = modelRequestPipeline.ok
    ? evaluateSecretAccessRequest(
        createSecretAccessReadinessRequest({
          scenario,
          requestedAt,
          evaluatedAt,
          grantGrantedAt,
          grantExpiresAt,
        }),
      )
    : null;
  const adapterManifest = createReadinessAdapterManifest(scenario);
  const adapterEvaluation =
    modelRequestPipeline.ok && secretAccessDecision?.outcome === "allowed"
      ? evaluateModelProviderAdapterForMockOnlyRequest(
          adapterManifest,
          modelRequestPipeline.request,
        )
      : null;
  const status = readinessStatus({
    modelPolicyDecision: policyDecision,
    modelRequestPipeline,
    secretAccessDecision,
    adapterEvaluation,
  });
  const failureStage = readinessFailureStage({
    modelPolicyDecision: policyDecision,
    modelRequestPipeline,
    secretAccessDecision,
    adapterEvaluation,
  });
  const safety = createSafetySummary({
    modelRequestPipeline,
    secretAccessDecision,
    adapterEvaluation,
  });

  return {
    dataSource: "synthetic_metadata_only",
    scenario,
    status,
    failureStage,
    readyForRealProviderInvocation: false,
    modelPolicyDecision: policyDecision,
    modelPermissionGrants,
    modelRequestPipeline,
    secretAccessDecision,
    adapterManifest,
    adapterEvaluation,
    safety,
  };
}

export async function runSyntheticModelApiReadinessSummary(
  input: SyntheticModelApiReadinessInput = {},
): Promise<SyntheticModelApiReadinessSafetySummary> {
  const result = await runSyntheticModelApiReadiness(input);

  return result.safety;
}

function createModelPermissionGrant(input: {
  readonly grantedAt: string;
  readonly expiresAt: string;
}): PermissionGrant {
  return {
    state: "granted",
    id: "grant-model-api-readiness",
    scope: "suggestion:create",
    purpose: modelReadinessPurpose,
    maxSensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    grantedAt: input.grantedAt,
    expiresAt: input.expiresAt,
  };
}

function createCredentialPermissionGrant(input: {
  readonly grantedAt: string;
  readonly expiresAt: string;
}): PermissionGrant {
  return {
    state: "granted",
    id: "grant-model-api-credential-boundary",
    scope: "api_token:use",
    purpose: credentialBoundaryPurpose,
    maxSensitivity: "highly_sensitive",
    dataBoundary: "local_ephemeral",
    retention: "session",
    grantedAt: input.grantedAt,
    expiresAt: input.expiresAt,
  };
}

async function evaluateModelReadinessPolicy(input: {
  readonly scenario: SyntheticModelApiReadinessScenario;
  readonly requestedAt: string;
  readonly evaluatedAt: string;
  readonly permissionGrants: readonly PermissionGrant[];
}): Promise<PolicyDecision & { readonly decisionId: string }> {
  const policy = new DefaultPolicyEngine(
    createPolicyRules(input.scenario),
    () => input.evaluatedAt,
  );
  const decision = await policy.evaluate({
    id: "model-api-readiness-request",
    kind: "model_api_readiness",
    scope: "suggestion:create",
    purpose: modelReadinessPurpose,
    requestedAt: input.requestedAt,
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    impacts: [],
    permissionGrants: input.permissionGrants,
  });

  return {
    ...decision,
    decisionId: `policy-model-api-readiness-${input.scenario}`,
  };
}

function createPolicyRules(
  scenario: SyntheticModelApiReadinessScenario,
): PolicyRuleSet {
  const confirmation =
    scenario === "policy_blocked"
      ? "blocked"
      : scenario === "requires_confirmation"
        ? "requires_confirmation"
        : "allowed";

  return {
    model_api_readiness: {
      risk: "low",
      scope: "suggestion:create",
      confirmation,
      maxSensitivity: "personal",
      dataBoundary: "local_ephemeral",
      retention: "session",
      impacts: [],
    },
  };
}

function createModelReadinessPipelineInput(input: {
  readonly scenario: SyntheticModelApiReadinessScenario;
  readonly requestedAt: string;
  readonly modelPermissionGrants: readonly PermissionGrant[];
  readonly policyDecision: PolicyDecision & { readonly decisionId: string };
}): Record<string, unknown> {
  return {
    id: "model-api-readiness-request",
    requestedAt: input.requestedAt,
    purpose: modelReadinessPurpose,
    scope: "suggestion:create",
    sensitivity: "personal",
    dataBoundary: "local_ephemeral",
    retention: "session",
    minimizedInput: {
      kind: "minimized_context_summary",
      fieldCount: 4,
      itemCount: 1,
      byteCount: 96,
      redacted: true,
      containsRawSensitiveInput: false,
      sensitivity: "personal",
      dataBoundary: "local_ephemeral",
      retention: "session",
    },
    permissionGrants: input.modelPermissionGrants,
    policyDecision: input.policyDecision,
    ...(input.scenario === "raw_prompt"
      ? { rawPrompt: "forbidden raw prompt fixture" }
      : {}),
  };
}

function createSecretAccessReadinessRequest(input: {
  readonly scenario: SyntheticModelApiReadinessScenario;
  readonly requestedAt: string;
  readonly evaluatedAt: string;
  readonly grantGrantedAt: string;
  readonly grantExpiresAt: string;
}): Record<string, unknown> {
  const secretReference = createSecretReference({
    kind: "secret_reference",
    id: "secret-ref:model-api-readiness",
    secretKind: "api_key",
    opaque: true,
    rawSecretIncluded: false,
    secretMaterialReturned: false,
  });

  return {
    kind: "secret_access_request",
    id: "secret-access-model-api-readiness",
    requestedAt: input.requestedAt,
    purpose: credentialBoundaryPurpose,
    scope: "api_token:use",
    sensitivity: "highly_sensitive",
    dataBoundary: "local_ephemeral",
    retention: "session",
    secretReference,
    credentialBoundary: createCredentialBoundary(),
    permissionGrant: createCredentialPermissionGrant({
      grantedAt: input.grantGrantedAt,
      expiresAt: input.grantExpiresAt,
    }),
    policy: {
      evaluationRequired: true,
      bypassAllowed: false,
      outcome: "allowed",
      decisionId: `policy-secret-access-${input.scenario}`,
      evaluatedAt: input.evaluatedAt,
      reason:
        "Synthetic policy allows opaque credential-reference evaluation only.",
      constraints: [
        "opaque-secret-reference-only",
        "no-secret-material-returned",
        "future-provider-invocation-still-unavailable",
      ],
    },
    audit: {
      auditEventId: `audit-secret-access-${input.scenario}`,
      recordedAt: input.evaluatedAt,
      summary:
        "Credential boundary evaluated an opaque reference for readiness only.",
      sensitiveDetailsRedacted: true,
      rawSecretIncluded: false,
      secretMaterialReturned: false,
    },
    ...(input.scenario === "raw_secret"
      ? { rawSecret: "forbidden-secret-material" }
      : {}),
  };
}

function createReadinessAdapterManifest(
  scenario: SyntheticModelApiReadinessScenario,
): ModelProviderAdapterManifest {
  const mode: ModelProviderAdapterMode =
    scenario === "adapter_unavailable" ? "unavailable" : "mock_only";

  return createModelProviderAdapterManifest({
    providerId: "synthetic-model-api-readiness-adapter",
    mode,
    dataBoundary: "local_ephemeral",
    retention: "session",
    requiresPolicy: true,
    requiresRedaction: true,
    modelInvocationPerformed: false,
    externalIo: false,
    networkCalled: false,
    acceptsRawPrompt: false,
    acceptsFullContext: false,
    acceptsCredentialMaterial: false,
    acceptsBearerMaterial: false,
  });
}

function readinessStatus(input: {
  readonly modelPolicyDecision: PolicyDecision;
  readonly modelRequestPipeline: ModelRequestPipelineResult;
  readonly secretAccessDecision: SecretAccessDecision | null;
  readonly adapterEvaluation: ModelProviderAdapterEvaluation | null;
}): SyntheticModelApiReadinessStatus {
  if (!input.modelRequestPipeline.ok) {
    return input.modelRequestPipeline.status === "requires_confirmation"
      ? "requires_confirmation"
      : "blocked";
  }

  if (
    input.secretAccessDecision?.outcome !== "allowed" ||
    input.adapterEvaluation?.status !== "accepted"
  ) {
    return "blocked";
  }

  return input.modelPolicyDecision.outcome === "allowed"
    ? "ready_for_mock_only_adapter"
    : "blocked";
}

function readinessFailureStage(input: {
  readonly modelPolicyDecision: PolicyDecision;
  readonly modelRequestPipeline: ModelRequestPipelineResult;
  readonly secretAccessDecision: SecretAccessDecision | null;
  readonly adapterEvaluation: ModelProviderAdapterEvaluation | null;
}): SyntheticModelApiReadinessFailureStage | null {
  if (!input.modelRequestPipeline.ok) {
    return input.modelPolicyDecision.outcome === "allowed"
      ? "model_request_pipeline"
      : "policy";
  }

  if (input.secretAccessDecision?.outcome !== "allowed") {
    return "credential_boundary";
  }

  if (input.adapterEvaluation?.status !== "accepted") {
    return "adapter_manifest";
  }

  return null;
}

function createSafetySummary(input: {
  readonly modelRequestPipeline: ModelRequestPipelineResult;
  readonly secretAccessDecision: SecretAccessDecision | null;
  readonly adapterEvaluation: ModelProviderAdapterEvaluation | null;
}): SyntheticModelApiReadinessSafetySummary {
  return {
    modelInvocationPerformed: false,
    providerInvoked: false,
    externalIo: false,
    networkCalled: false,
    persisted: false,
    secretMaterialReturned: false,
    rawSecretIncluded: false,
    secretStoreConnected: false,
    actionExecuted: false,
    performedEffects: [],
    modelRequestCreated: input.modelRequestPipeline.ok,
    secretAccessAllowed: input.secretAccessDecision?.outcome === "allowed",
    adapterAccepted: input.adapterEvaluation?.status === "accepted",
  };
}
