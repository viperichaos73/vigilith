import {
  createModelProviderAdapterManifest,
  normalizeModelRequest,
} from "@vigilith/model-provider";
import type {
  ModelProviderAdapterComplianceResult,
  ModelProviderAdapterManifest,
  ModelRequest,
} from "@vigilith/model-provider";

export type ModelApiAdapterStatus = "disabled";

export type ModelApiBlockedReason =
  | "model_api_adapter_disabled"
  | "real_model_api_not_configured";

interface ModelApiBlockedResultBase {
  readonly requestId: string;
  readonly providerId: string;
  readonly adapterMode: "disabled";
  readonly status: "blocked";
  readonly reason: ModelApiBlockedReason;
  readonly summary: string;
  readonly requiresPolicy: true;
  readonly requiresRedaction: true;
  readonly modelInvocationPerformed: false;
  readonly externalIo: false;
  readonly networkCalled: false;
  readonly rawPromptIncluded: false;
  readonly fullContextIncluded: false;
  readonly credentialMaterialIncluded: false;
  readonly bearerMaterialIncluded: false;
  readonly secretMaterialReturned: false;
}

export interface ModelApiPreparedRequest extends ModelApiBlockedResultBase {
  readonly kind: "model_api_prepared_request";
}

export interface ModelApiBlockedGenerationResult
  extends ModelApiBlockedResultBase {
  readonly kind: "model_api_generation_result";
}

type ModelApiBlockedResultKind =
  | ModelApiPreparedRequest["kind"]
  | ModelApiBlockedGenerationResult["kind"];

export interface ModelApiAdapter {
  readonly providerId: string;
  readonly status: ModelApiAdapterStatus;
  getProviderManifest(): ModelProviderAdapterManifest;
  prepareRequest(request: ModelRequest): Promise<ModelApiPreparedRequest>;
  generate(request: ModelRequest): Promise<ModelApiBlockedGenerationResult>;
}

export const manifest: ModelProviderAdapterManifest =
  createModelProviderAdapterManifest({
    providerId: "model-api",
    mode: "unavailable",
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

export class DisabledModelApiAdapter implements ModelApiAdapter {
  readonly providerId: string;
  readonly status = "disabled" as const;

  constructor(providerId = manifest.providerId) {
    this.providerId = providerId;
  }

  getProviderManifest(): ModelProviderAdapterManifest {
    if (this.providerId === manifest.providerId) {
      return manifest;
    }

    return createModelProviderAdapterManifest({
      ...manifest,
      providerId: this.providerId,
    });
  }

  async prepareRequest(request: ModelRequest): Promise<ModelApiPreparedRequest> {
    const normalized = normalizeModelRequest(request);

    return blockedResult(
      "model_api_prepared_request",
      normalized.id,
      this.providerId,
      "model_api_adapter_disabled",
      "Model API adapter is disabled; no request was prepared for a provider.",
    );
  }

  async generate(
    request: ModelRequest,
  ): Promise<ModelApiBlockedGenerationResult> {
    const normalized = normalizeModelRequest(request);

    return blockedResult(
      "model_api_generation_result",
      normalized.id,
      this.providerId,
      "real_model_api_not_configured",
      "Model API adapter is disabled; no model invocation was performed.",
    );
  }
}

function blockedResult(
  kind: ModelApiPreparedRequest["kind"],
  requestId: string,
  providerId: string,
  reason: ModelApiBlockedReason,
  summary: string,
): ModelApiPreparedRequest;
function blockedResult(
  kind: ModelApiBlockedGenerationResult["kind"],
  requestId: string,
  providerId: string,
  reason: ModelApiBlockedReason,
  summary: string,
): ModelApiBlockedGenerationResult;
function blockedResult(
  kind: ModelApiBlockedResultKind,
  requestId: string,
  providerId: string,
  reason: ModelApiBlockedReason,
  summary: string,
): ModelApiPreparedRequest | ModelApiBlockedGenerationResult {
  const base: ModelApiBlockedResultBase & ModelProviderAdapterComplianceResult = {
    requestId,
    providerId,
    adapterMode: "disabled",
    status: "blocked",
    reason,
    summary,
    requiresPolicy: true,
    requiresRedaction: true,
    modelInvocationPerformed: false,
    externalIo: false,
    networkCalled: false,
    rawPromptIncluded: false,
    fullContextIncluded: false,
    credentialMaterialIncluded: false,
    bearerMaterialIncluded: false,
    secretMaterialReturned: false,
  };

  if (kind === "model_api_prepared_request") {
    return {
      kind,
      ...base,
    };
  }

  return {
    kind,
    ...base,
  };
}
