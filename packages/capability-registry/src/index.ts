import {
  actionImpacts,
  actionKinds,
  classifyActionRisk,
  dataBoundaries,
  dataSensitivities,
  dataSensitivityRank,
  defaultPermissionPolicy,
  isWithinRetentionBoundary,
  permissionRetentions,
  permissionScopes,
  requiresMandatoryConfirmation,
  riskLevels,
} from "@vigilith/permissions";
import type {
  ActionImpact,
  ActionKind,
  DataBoundary,
  DataSensitivity,
  PermissionRetention,
  PermissionScope,
  RiskLevel,
} from "@vigilith/permissions";

export interface CapabilityPermissionRequirement {
  readonly scope: PermissionScope;
  readonly purpose: string;
}

export interface CapabilityPolicyRequirement {
  readonly policyRequired: true;
  readonly bypassAllowed: false;
  readonly requiresConfirmation: boolean;
}

export interface CapabilityDataBoundary {
  readonly sensitivity: DataSensitivity;
  readonly mode: DataBoundary;
  readonly retention: PermissionRetention;
}

export interface VigilithCapabilityManifest {
  readonly capabilityId: string;
  readonly actionKind: ActionKind;
  readonly permission: CapabilityPermissionRequirement;
  readonly riskFloor: RiskLevel;
  readonly dataBoundary: CapabilityDataBoundary;
  readonly impacts: readonly ActionImpact[];
  readonly policy: CapabilityPolicyRequirement;
}

export type CapabilityLookupStatus = "found" | "blocked";

export type CapabilityLookupReason =
  | "manifest_found"
  | "manifest_missing"
  | "manifest_malformed"
  | "capability_not_found"
  | "duplicate_capability_id"
  | "invalid_capability_id";

export interface CapabilityLookupFoundResult {
  readonly status: "found";
  readonly reason: "manifest_found";
  readonly capabilityId: string;
  readonly manifest: VigilithCapabilityManifest;
  readonly permission: CapabilityPermissionRequirement;
  readonly riskFloor: RiskLevel;
  readonly dataBoundary: CapabilityDataBoundary;
  readonly impacts: readonly ActionImpact[];
  readonly policy: CapabilityPolicyRequirement;
  readonly constraints: readonly string[];
  readonly diagnostics: readonly string[];
}

export interface CapabilityLookupBlockedResult {
  readonly status: "blocked";
  readonly reason: Exclude<CapabilityLookupReason, "manifest_found">;
  readonly capabilityId: string;
  readonly permission: CapabilityPermissionRequirement;
  readonly riskFloor: "critical";
  readonly dataBoundary: CapabilityDataBoundary;
  readonly impacts: readonly ActionImpact[];
  readonly policy: CapabilityPolicyRequirement;
  readonly constraints: readonly string[];
  readonly diagnostics: readonly string[];
}

export type CapabilityLookupResult =
  | CapabilityLookupFoundResult
  | CapabilityLookupBlockedResult;

export interface CapabilityRegistry {
  lookup(capabilityId: string): CapabilityLookupResult;
  list(): readonly VigilithCapabilityManifest[];
  invalidManifests(): readonly CapabilityLookupBlockedResult[];
}

const manifestKeys = [
  "capabilityId",
  "actionKind",
  "permission",
  "riskFloor",
  "dataBoundary",
  "impacts",
  "policy",
] as const;

const permissionKeys = ["scope", "purpose"] as const;
const dataBoundaryKeys = ["sensitivity", "mode", "retention"] as const;
const policyKeys = [
  "policyRequired",
  "bypassAllowed",
  "requiresConfirmation",
] as const;

const failClosedPermission: CapabilityPermissionRequirement = {
  scope: "permissions:modify",
  purpose: "Fail closed until a valid capability manifest is registered.",
};

const failClosedDataBoundary: CapabilityDataBoundary = {
  sensitivity: "highly_sensitive",
  mode: "local_ephemeral",
  retention: "do_not_store",
};

const failClosedPolicy: CapabilityPolicyRequirement = {
  policyRequired: true,
  bypassAllowed: false,
  requiresConfirmation: true,
};

const failClosedImpacts: readonly ActionImpact[] = ["privacy_sensitive"];

const failClosedConstraints = [
  "fail-closed",
  "policy-engine-required",
  "no-bypass",
  "confirmation-required",
  "no-execution",
] as const;

const riskLevelRank: Readonly<Record<RiskLevel, number>> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

export function normalizeCapabilityManifest(
  input: unknown,
): CapabilityLookupResult {
  const diagnostics: string[] = [];
  const capabilityId = readCapabilityId(input);

  if (input === undefined || input === null) {
    return failClosedLookup(capabilityId, "manifest_missing", [
      "manifest must be an object",
    ]);
  }

  if (!isRecord(input)) {
    return failClosedLookup(capabilityId, "manifest_malformed", [
      "manifest must be an object",
    ]);
  }

  requireOnlyKeys(input, manifestKeys, "manifest", diagnostics);

  if (!isNonEmptyString(input.capabilityId)) {
    diagnostics.push("capabilityId must be a non-empty string");
  }

  if (!isActionKind(input.actionKind)) {
    diagnostics.push("actionKind must be a known provider-neutral action kind");
  }

  const permission = normalizePermission(input.permission, diagnostics);
  const riskFloor = normalizeRiskFloor(input.riskFloor, diagnostics);
  const dataBoundary = normalizeDataBoundary(input.dataBoundary, diagnostics);
  const impacts = normalizeImpacts(input.impacts, diagnostics);
  const policy = normalizePolicy(input.policy, diagnostics);
  const actionPolicy = isActionKind(input.actionKind)
    ? defaultPermissionPolicy.actions[input.actionKind]
    : undefined;

  if (
    isActionKind(input.actionKind) &&
    riskFloor !== undefined &&
    riskLevelRank[riskFloor] <
      riskLevelRank[classifyActionRisk({ kind: input.actionKind })]
  ) {
    diagnostics.push(
      "riskFloor must not be lower than the provider-neutral action risk classification",
    );
  }

  if (isActionKind(input.actionKind) && actionPolicy === undefined) {
    diagnostics.push("actionKind must have a provider-neutral policy rule");
  }

  if (
    actionPolicy !== undefined &&
    permission !== undefined &&
    permission.scope !== actionPolicy.scope
  ) {
    diagnostics.push(
      "permission.scope must match the provider-neutral action policy scope",
    );
  }

  if (actionPolicy !== undefined && dataBoundary !== undefined) {
    if (
      dataSensitivityRank[dataBoundary.sensitivity] >
      dataSensitivityRank[actionPolicy.maxSensitivity]
    ) {
      diagnostics.push(
        "dataBoundary.sensitivity must stay within the provider-neutral action sensitivity ceiling",
      );
    }

    if (dataBoundary.mode !== actionPolicy.dataBoundary) {
      diagnostics.push(
        "dataBoundary.mode must match the provider-neutral action policy boundary",
      );
    }

    if (
      !isWithinRetentionBoundary(
        dataBoundary.retention,
        actionPolicy.retention,
      )
    ) {
      diagnostics.push(
        "dataBoundary.retention must stay within the provider-neutral action retention boundary",
      );
    }
  }

  if (
    riskFloor !== undefined &&
    impacts !== undefined &&
    policy !== undefined &&
    requiresMandatoryConfirmation({ risk: riskFloor, impacts }) &&
    policy.requiresConfirmation !== true
  ) {
    diagnostics.push(
      "policy.requiresConfirmation must be true for high-risk, critical, or mandatory-impact capabilities",
    );
  }

  if (
    diagnostics.length > 0 ||
    !isNonEmptyString(input.capabilityId) ||
    !isActionKind(input.actionKind) ||
    permission === undefined ||
    riskFloor === undefined ||
    dataBoundary === undefined ||
    impacts === undefined ||
    policy === undefined
  ) {
    return failClosedLookup(capabilityId, "manifest_malformed", diagnostics);
  }

  return foundLookup({
    capabilityId: input.capabilityId,
    actionKind: input.actionKind,
    permission,
    riskFloor,
    dataBoundary,
    impacts,
    policy,
  });
}

export function createInMemoryCapabilityRegistry(
  manifests: readonly unknown[] = [],
): CapabilityRegistry {
  const validById = new Map<string, VigilithCapabilityManifest>();
  const invalidById = new Map<string, CapabilityLookupBlockedResult>();
  const missingOrUnidentified: CapabilityLookupBlockedResult[] = [];

  for (const input of manifests) {
    const result = normalizeCapabilityManifest(input);

    if (result.status === "blocked") {
      if (result.capabilityId === "unknown") {
        missingOrUnidentified.push(result);
      } else {
        validById.delete(result.capabilityId);
        invalidById.set(result.capabilityId, result);
      }
      continue;
    }

    if (
      validById.has(result.capabilityId) ||
      invalidById.has(result.capabilityId)
    ) {
      validById.delete(result.capabilityId);
      invalidById.set(
        result.capabilityId,
        failClosedLookup(result.capabilityId, "duplicate_capability_id", [
          "capabilityId must be unique within the registry",
        ]),
      );
      continue;
    }

    validById.set(result.capabilityId, cloneManifest(result.manifest));
  }

  return {
    lookup(capabilityId: string): CapabilityLookupResult {
      if (!isNonEmptyString(capabilityId)) {
        return failClosedLookup("unknown", "invalid_capability_id", [
          "capabilityId must be a non-empty string",
        ]);
      }

      const invalid = invalidById.get(capabilityId);
      if (invalid !== undefined) {
        return cloneBlockedResult(invalid);
      }

      const manifest = validById.get(capabilityId);
      if (manifest === undefined) {
        return failClosedLookup(capabilityId, "capability_not_found", [
          "capability manifest is not registered",
        ]);
      }

      return foundLookup(manifest);
    },

    list(): readonly VigilithCapabilityManifest[] {
      return [...validById.values()]
        .filter((manifest) => !invalidById.has(manifest.capabilityId))
        .sort((first, second) =>
          first.capabilityId.localeCompare(second.capabilityId),
        )
        .map(cloneManifest);
    },

    invalidManifests(): readonly CapabilityLookupBlockedResult[] {
      return [
        ...missingOrUnidentified,
        ...[...invalidById.values()].sort((first, second) =>
          first.capabilityId.localeCompare(second.capabilityId),
        ),
      ].map(cloneBlockedResult);
    },
  };
}

function foundLookup(
  manifest: VigilithCapabilityManifest,
): CapabilityLookupFoundResult {
  const cloned = cloneManifest(manifest);

  return {
    status: "found",
    reason: "manifest_found",
    capabilityId: cloned.capabilityId,
    manifest: cloned,
    permission: cloned.permission,
    riskFloor: cloned.riskFloor,
    dataBoundary: cloned.dataBoundary,
    impacts: [...cloned.impacts],
    policy: cloned.policy,
    constraints: foundConstraints(cloned.policy),
    diagnostics: [],
  };
}

function failClosedLookup(
  capabilityId: string,
  reason: Exclude<CapabilityLookupReason, "manifest_found">,
  diagnostics: readonly string[],
): CapabilityLookupBlockedResult {
  return {
    status: "blocked",
    reason,
    capabilityId,
    permission: { ...failClosedPermission },
    riskFloor: "critical",
    dataBoundary: { ...failClosedDataBoundary },
    impacts: [...failClosedImpacts],
    policy: { ...failClosedPolicy },
    constraints: [...failClosedConstraints],
    diagnostics: [...diagnostics],
  };
}

function foundConstraints(
  policy: CapabilityPolicyRequirement,
): readonly string[] {
  const constraints = ["policy-engine-required", "no-bypass"];

  if (policy.requiresConfirmation) {
    constraints.push("confirmation-required");
  }

  return constraints;
}

function normalizePermission(
  value: unknown,
  diagnostics: string[],
): CapabilityPermissionRequirement | undefined {
  if (!isRecord(value)) {
    diagnostics.push("permission must be an object");
    return undefined;
  }

  requireOnlyKeys(value, permissionKeys, "permission", diagnostics);

  if (!isPermissionScope(value.scope)) {
    diagnostics.push("permission.scope must be a known permission scope");
  }

  if (!isNonEmptyString(value.purpose)) {
    diagnostics.push("permission.purpose must be a non-empty string");
  }

  if (!isPermissionScope(value.scope) || !isNonEmptyString(value.purpose)) {
    return undefined;
  }

  return {
    scope: value.scope,
    purpose: value.purpose,
  };
}

function normalizeRiskFloor(
  value: unknown,
  diagnostics: string[],
): RiskLevel | undefined {
  if (!isRiskLevel(value)) {
    diagnostics.push("riskFloor must be low, medium, high, or critical");
    return undefined;
  }

  return value;
}

function normalizeDataBoundary(
  value: unknown,
  diagnostics: string[],
): CapabilityDataBoundary | undefined {
  if (!isRecord(value)) {
    diagnostics.push("dataBoundary must be an object");
    return undefined;
  }

  requireOnlyKeys(value, dataBoundaryKeys, "dataBoundary", diagnostics);

  if (!isDataSensitivity(value.sensitivity)) {
    diagnostics.push("dataBoundary.sensitivity must be a known sensitivity");
  }

  if (!isDataBoundary(value.mode)) {
    diagnostics.push("dataBoundary.mode must be a known data boundary");
  }

  if (!isPermissionRetention(value.retention)) {
    diagnostics.push("dataBoundary.retention must be a known retention value");
  }

  if (
    !isDataSensitivity(value.sensitivity) ||
    !isDataBoundary(value.mode) ||
    !isPermissionRetention(value.retention)
  ) {
    return undefined;
  }

  return {
    sensitivity: value.sensitivity,
    mode: value.mode,
    retention: value.retention,
  };
}

function normalizeImpacts(
  value: unknown,
  diagnostics: string[],
): readonly ActionImpact[] | undefined {
  if (!Array.isArray(value)) {
    diagnostics.push("impacts must be an array");
    return undefined;
  }

  if (!value.every(isActionImpact)) {
    diagnostics.push("impacts must contain only known action impacts");
    return undefined;
  }

  const unique = new Set(value);
  if (unique.size !== value.length) {
    diagnostics.push("impacts must not contain duplicates");
    return undefined;
  }

  return actionImpacts.filter((impact) => unique.has(impact));
}

function normalizePolicy(
  value: unknown,
  diagnostics: string[],
): CapabilityPolicyRequirement | undefined {
  if (!isRecord(value)) {
    diagnostics.push("policy must be an object");
    return undefined;
  }

  requireOnlyKeys(value, policyKeys, "policy", diagnostics);

  if (value.policyRequired !== true) {
    diagnostics.push("policy.policyRequired must be true");
  }

  if (value.bypassAllowed !== false) {
    diagnostics.push("policy.bypassAllowed must be false");
  }

  if (typeof value.requiresConfirmation !== "boolean") {
    diagnostics.push("policy.requiresConfirmation must be a boolean");
  }

  if (
    value.policyRequired !== true ||
    value.bypassAllowed !== false ||
    typeof value.requiresConfirmation !== "boolean"
  ) {
    return undefined;
  }

  return {
    policyRequired: true,
    bypassAllowed: false,
    requiresConfirmation: value.requiresConfirmation,
  };
}

function cloneManifest(
  manifest: VigilithCapabilityManifest,
): VigilithCapabilityManifest {
  return {
    capabilityId: manifest.capabilityId,
    actionKind: manifest.actionKind,
    permission: { ...manifest.permission },
    riskFloor: manifest.riskFloor,
    dataBoundary: { ...manifest.dataBoundary },
    impacts: [...manifest.impacts],
    policy: { ...manifest.policy },
  };
}

function cloneBlockedResult(
  result: CapabilityLookupBlockedResult,
): CapabilityLookupBlockedResult {
  return {
    status: "blocked",
    reason: result.reason,
    capabilityId: result.capabilityId,
    permission: { ...result.permission },
    riskFloor: "critical",
    dataBoundary: { ...result.dataBoundary },
    impacts: [...result.impacts],
    policy: { ...result.policy },
    constraints: [...result.constraints],
    diagnostics: [...result.diagnostics],
  };
}

function readCapabilityId(input: unknown): string {
  if (!isRecord(input) || !isNonEmptyString(input.capabilityId)) {
    return "unknown";
  }

  return input.capabilityId;
}

function requireOnlyKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
  label: string,
  diagnostics: string[],
): void {
  const allowed = new Set(keys);

  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      diagnostics.push(
        `${label}.${key} is not a provider-neutral manifest field`,
      );
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isActionKind(value: unknown): value is ActionKind {
  return actionKinds.includes(value as ActionKind);
}

function isPermissionScope(value: unknown): value is PermissionScope {
  return permissionScopes.includes(value as PermissionScope);
}

function isRiskLevel(value: unknown): value is RiskLevel {
  return riskLevels.includes(value as RiskLevel);
}

function isDataSensitivity(value: unknown): value is DataSensitivity {
  return dataSensitivities.includes(value as DataSensitivity);
}

function isDataBoundary(value: unknown): value is DataBoundary {
  return dataBoundaries.includes(value as DataBoundary);
}

function isPermissionRetention(value: unknown): value is PermissionRetention {
  return permissionRetentions.includes(value as PermissionRetention);
}

function isActionImpact(value: unknown): value is ActionImpact {
  return actionImpacts.includes(value as ActionImpact);
}
