import type {
  ActionRouter,
  PolicyGateEvaluation,
  RouteActionResult,
} from "@vigilith/action-router";
import {
  createActionProposal,
} from "@vigilith/actions";
import type {
  ActionProposal,
  ActionProposalInput,
} from "@vigilith/actions";
import type {
  CapabilityLookupFoundResult,
  CapabilityLookupResult,
  CapabilityPolicyRequirement,
  CapabilityRegistry,
  VigilithCapabilityManifest,
} from "@vigilith/capability-registry";
import type { PlanPolicyRequirement } from "@vigilith/decision-engine";
import type { ConfirmationReceipt } from "@vigilith/policy-engine";
import {
  dataSensitivityRank,
  permissionRetentionRank,
} from "@vigilith/permissions";
import type {
  ActionImpact,
  ActionKind,
  DataBoundary,
  DataSensitivity,
  PermissionGrantRecord as PermissionGrant,
  PermissionRetention,
  PermissionScope,
  PolicyOutcome,
  RiskLevel,
} from "@vigilith/permissions";

export type TaskGraphExecutionMode = "dry_run";
export type TaskGraphCapabilityExecutionMode = "dry_run_only";
export type TaskEdgeKind = "depends_on";
export type TaskNodeDryRunStatus =
  | "dry_run"
  | "blocked"
  | "review_required";
export type TaskGraphDryRunStatus =
  | "dry_run"
  | "blocked"
  | "review_required";

export interface TaskCapabilityPermissionRequirement {
  readonly scope: PermissionScope;
  readonly purpose: string;
}

export interface TaskCapabilityDataBoundary {
  readonly sensitivity: DataSensitivity;
  readonly mode: DataBoundary;
  readonly retention: PermissionRetention;
}

export interface TaskCapabilityContract {
  readonly capabilityId: string;
  readonly actionKind: ActionKind;
  readonly permission: TaskCapabilityPermissionRequirement;
  readonly riskFloor: RiskLevel;
  readonly dataBoundary: TaskCapabilityDataBoundary;
  readonly impacts: readonly ActionImpact[];
  readonly policy: CapabilityPolicyRequirement;
  readonly executionMode: TaskGraphCapabilityExecutionMode;
  readonly realExecutionAvailable: false;
  readonly policyEvaluationRequired: true;
}

export type TaskCapabilityContractInput =
  | VigilithCapabilityManifest
  | CapabilityLookupFoundResult;

export type TaskNodePolicyMetadata = PlanPolicyRequirement;

export interface TaskCapabilityMetadata {
  readonly capabilityId: string;
  readonly providerNeutral: true;
  readonly executionMode: TaskGraphCapabilityExecutionMode;
  readonly realExecutionAvailable: false;
  readonly actionKind: ActionKind;
  readonly actionType: string;
  readonly scope: PermissionScope;
  readonly riskFloor: RiskLevel;
}

export interface TaskNode {
  readonly id: string;
  readonly label: string;
  readonly capability: TaskCapabilityMetadata;
  readonly action: ActionProposal;
  readonly policy: TaskNodePolicyMetadata;
  readonly policyEvaluationRequired: true;
  readonly executed: false;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly permissionGrants: readonly PermissionGrant[];
  readonly confirmationReceipts?: readonly ConfirmationReceipt[];
}

export interface TaskNodeInput {
  readonly id: string;
  readonly label: string;
  readonly capabilityId: string;
  readonly action: ActionProposalInput;
  readonly policy: TaskNodePolicyMetadata;
  readonly sensitivity: DataSensitivity;
  readonly dataBoundary: DataBoundary;
  readonly retention: PermissionRetention;
  readonly impacts: readonly ActionImpact[];
  readonly permissionGrants: readonly PermissionGrant[];
  readonly confirmationReceipts?: readonly ConfirmationReceipt[];
}

export interface TaskEdge {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly kind: TaskEdgeKind;
}

export interface TaskEdgeInput {
  readonly id: string;
  readonly from: string;
  readonly to: string;
}

export interface TaskGraph {
  readonly id: string;
  readonly createdAt: string;
  readonly nodes: readonly TaskNode[];
  readonly edges: readonly TaskEdge[];
}

export interface TaskGraphPlan extends TaskGraph {
  readonly plannerDecisionId?: string;
  readonly executionMode: TaskGraphExecutionMode;
  readonly policyEvaluationRequired: true;
  readonly executed: false;
}

export interface TaskGraphPlanInput {
  readonly id: string;
  readonly createdAt: string;
  readonly plannerDecisionId?: string;
  readonly nodes: readonly TaskNodeInput[];
  readonly edges: readonly TaskEdgeInput[];
}

export interface TaskNodeDryRunResult {
  readonly nodeId: string;
  readonly actionId: string;
  readonly capabilityId: string;
  readonly status: TaskNodeDryRunStatus;
  readonly reason: string;
  readonly constraints: readonly string[];
  readonly recordedAt: string;
  readonly policyEvaluationRequired: true;
  readonly executed: false;
  readonly performedEffects: 0;
  readonly blockedByNodeIds?: readonly string[];
  readonly routeResult?: RouteActionResult;
  readonly policyDecision?: RouteActionResult["policyDecision"];
  readonly gateDecision?: RouteActionResult["gateDecision"];
}

export interface TaskGraphDryRunResult {
  readonly graphId: string;
  readonly status: TaskGraphDryRunStatus;
  readonly reason: string;
  readonly startedAt: string;
  readonly completedAt: string;
  readonly executionMode: TaskGraphExecutionMode;
  readonly policyEvaluationRequired: true;
  readonly executed: false;
  readonly performedEffects: 0;
  readonly nodeResults: readonly TaskNodeDryRunResult[];
  readonly blockedNodeIds: readonly string[];
  readonly reviewRequiredNodeIds: readonly string[];
}

export interface TaskGraphDryRunRuntimeInput {
  readonly router: ActionRouter;
  readonly capabilities?: readonly TaskCapabilityContract[];
  readonly capabilityRegistry?: CapabilityRegistry;
  readonly now?: () => string;
}

type GraphOrderResult =
  | { readonly ok: true; readonly nodes: readonly TaskNode[] }
  | {
      readonly ok: false;
      readonly reason: string;
      readonly constraints: readonly string[];
    };

type NodeBlock = {
  readonly reason: string;
  readonly constraints: readonly string[];
};

const defaultClock = () => new Date().toISOString();

const riskLevelRank: Readonly<Record<RiskLevel, number>> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 3,
};

const outcomeRank: Readonly<Record<PolicyOutcome, number>> = {
  allowed: 0,
  requires_confirmation: 1,
  blocked: 2,
};

export function createTaskCapabilityContract(
  input: TaskCapabilityContractInput,
): TaskCapabilityContract {
  const manifest = "status" in input ? input.manifest : input;

  return {
    capabilityId: manifest.capabilityId,
    actionKind: manifest.actionKind,
    permission: { ...manifest.permission },
    riskFloor: manifest.riskFloor,
    dataBoundary: { ...manifest.dataBoundary },
    impacts: [...manifest.impacts],
    policy: { ...manifest.policy },
    executionMode: "dry_run_only",
    realExecutionAvailable: false,
    policyEvaluationRequired: true,
  };
}

export function createTaskNodePolicyMetadata(
  input: PlanPolicyRequirement,
): TaskNodePolicyMetadata {
  return {
    id: input.id,
    stepId: input.stepId,
    scope: input.scope,
    purpose: input.purpose,
    risk: input.risk,
    sensitivity: input.sensitivity,
    dataBoundary: input.dataBoundary,
    retention: input.retention,
    impacts: [...input.impacts],
    dangerousReasons: [...input.dangerousReasons],
    requiredOutcome: input.requiredOutcome,
    policyEvaluationRequired: true,
  };
}

export function createTaskGraphPlan(input: TaskGraphPlanInput): TaskGraphPlan {
  return {
    id: input.id,
    createdAt: input.createdAt,
    ...(input.plannerDecisionId === undefined
      ? {}
      : { plannerDecisionId: input.plannerDecisionId }),
    nodes: input.nodes.map(createTaskNode),
    edges: input.edges.map((edge) => ({
      id: edge.id,
      from: edge.from,
      to: edge.to,
      kind: "depends_on" as const,
    })),
    executionMode: "dry_run",
    policyEvaluationRequired: true,
    executed: false,
  };
}

export function createTaskGraphDryRunRuntime(
  input: TaskGraphDryRunRuntimeInput,
): TaskGraphDryRunRuntime {
  return new TaskGraphDryRunRuntime(input);
}

export class TaskGraphDryRunRuntime {
  private readonly router: ActionRouter;
  private readonly capabilityById: ReadonlyMap<string, TaskCapabilityContract>;
  private readonly capabilityRegistry: CapabilityRegistry | undefined;
  private readonly now: () => string;

  constructor(input: TaskGraphDryRunRuntimeInput) {
    this.router = input.router;
    this.capabilityById = new Map(
      (input.capabilities ?? []).map((capability) => [
        capability.capabilityId,
        capability,
      ]),
    );
    this.capabilityRegistry = input.capabilityRegistry;
    this.now = input.now ?? defaultClock;
  }

  async dryRun(plan: TaskGraphPlan): Promise<TaskGraphDryRunResult> {
    const startedAt = this.now();
    const order = orderTaskNodes(plan);

    if (!order.ok) {
      return this.blockGraph(plan, order.reason, order.constraints, startedAt);
    }

    const nodeResults: TaskNodeDryRunResult[] = [];
    const resultByNodeId = new Map<string, TaskNodeDryRunResult>();

    for (const node of order.nodes) {
      const dependencyIds = dependenciesFor(plan, node.id);
      const blockedDependencies = dependencyIds.filter((dependencyId) => {
        const dependencyResult = resultByNodeId.get(dependencyId);
        return dependencyResult === undefined || dependencyResult.status !== "dry_run";
      });

      if (blockedDependencies.length > 0) {
        const result = blockedNodeResult(
          node,
          "dependency_not_dry_run",
          ["dependency-must-dry-run-first", "fail-closed", "no-execution"],
          this.now(),
          blockedDependencies,
        );
        nodeResults.push(result);
        resultByNodeId.set(node.id, result);
        continue;
      }

      const capabilityResolution = this.resolveCapability(node.capability.capabilityId);
      if (capabilityResolution.status === "blocked") {
        const result = blockedNodeResult(
          node,
          capabilityResolution.reason,
          capabilityResolution.constraints,
          this.now(),
        );
        nodeResults.push(result);
        resultByNodeId.set(node.id, result);
        continue;
      }

      const block = this.validateRunnableNode(node, capabilityResolution.contract);
      if (block !== undefined) {
        const result = blockedNodeResult(
          node,
          block.reason,
          block.constraints,
          this.now(),
        );
        nodeResults.push(result);
        resultByNodeId.set(node.id, result);
        continue;
      }

      const result = await this.routeNodeDryRun(node);
      nodeResults.push(result);
      resultByNodeId.set(node.id, result);
    }

    return graphResult(plan.id, nodeResults, startedAt, this.now());
  }

  private resolveCapability(
    capabilityId: string,
  ):
    | { readonly status: "found"; readonly contract: TaskCapabilityContract }
    | { readonly status: "blocked"; readonly reason: string; readonly constraints: readonly string[] } {
    const direct = this.capabilityById.get(capabilityId);

    if (direct !== undefined) {
      return { status: "found", contract: direct };
    }

    if (this.capabilityRegistry === undefined) {
      return {
        status: "blocked",
        reason: "unknown_capability",
        constraints: [
          "declared-capability-required",
          "dry-run-only",
          "fail-closed",
        ],
      };
    }

    const lookup = this.capabilityRegistry.lookup(capabilityId);
    if (lookup.status === "blocked") {
      return {
        status: "blocked",
        reason: lookup.reason,
        constraints: [...lookup.constraints],
      };
    }

    return {
      status: "found",
      contract: createTaskCapabilityContract(lookup),
    };
  }

  private validateRunnableNode(
    node: TaskNode,
    capability: TaskCapabilityContract,
  ): NodeBlock | undefined {
    if (
      node.policyEvaluationRequired !== true ||
      node.action.policyEvaluationRequired !== true ||
      node.executed !== false ||
      node.policy.policyEvaluationRequired !== true
    ) {
      return {
        reason: "node_must_be_unexecuted_and_policy_gated",
        constraints: [
          "policy-engine-required",
          "node-executed-false-required",
          "no-bypass",
          "fail-closed",
        ],
      };
    }

    if (!hasPolicyContext(node)) {
      return {
        reason: "policy_context_required",
        constraints: [
          "explicit-sensitivity-boundary-and-retention-required",
          "explicit-impacts-required",
          "explicit-permission-grants-required",
          "fail-closed",
        ],
      };
    }

    if (!isDryRunNodeCapability(node)) {
      return {
        reason: "invalid_node_capability_metadata",
        constraints: [
          "provider-neutral-capability-required",
          "dry-run-only",
          "no-real-execution",
          "fail-closed",
        ],
      };
    }

    if (!isDryRunCapabilityContract(capability)) {
      return {
        reason: "invalid_capability_contract",
        constraints: [
          "capability-must-be-dry-run-only",
          "policy-engine-required",
          "no-real-execution",
          "fail-closed",
        ],
      };
    }

    if (capability.actionKind !== node.action.kind) {
      return {
        reason: "unsupported_action_kind_for_capability",
        constraints: [
          "capability-action-kind-match-required",
          "fail-closed",
          "no-execution",
        ],
      };
    }

    if (
      node.capability.actionKind !== capability.actionKind ||
      node.capability.actionKind !== node.action.kind ||
      node.capability.actionType !== node.action.type ||
      node.capability.scope !== capability.permission.scope ||
      node.capability.scope !== node.action.scope
    ) {
      return {
        reason: "capability_action_metadata_mismatch",
        constraints: [
          "node-action-metadata-must-match-capability-metadata",
          "fail-closed",
          "no-execution",
        ],
      };
    }

    if (
      node.policy.scope !== capability.permission.scope ||
      node.policy.scope !== node.action.scope ||
      node.policy.purpose !== node.action.purpose ||
      node.policy.risk !== node.action.risk ||
      node.policy.sensitivity !== node.sensitivity ||
      node.policy.dataBoundary !== node.dataBoundary ||
      node.policy.retention !== node.retention ||
      !sameImpacts(node.policy.impacts, node.impacts)
    ) {
      return {
        reason: "node_policy_metadata_mismatch",
        constraints: [
          "planner-policy-metadata-must-match-task-node",
          "fail-closed",
          "no-execution",
        ],
      };
    }

    if (riskLevelRank[node.policy.risk] < riskLevelRank[capability.riskFloor]) {
      return {
        reason: "node_policy_below_capability_risk_floor",
        constraints: [
          "capability-risk-floor-must-be-respected",
          "fail-closed",
          "no-execution",
        ],
      };
    }

    if (
      dataSensitivityRank[node.sensitivity] >
      dataSensitivityRank[capability.dataBoundary.sensitivity]
    ) {
      return {
        reason: "node_sensitivity_exceeds_capability_boundary",
        constraints: [
          "capability-sensitivity-ceiling-must-be-respected",
          "fail-closed",
          "no-execution",
        ],
      };
    }

    if (node.dataBoundary !== capability.dataBoundary.mode) {
      return {
        reason: "node_data_boundary_exceeds_capability_boundary",
        constraints: [
          "capability-data-boundary-must-match",
          "fail-closed",
          "no-execution",
        ],
      };
    }

    if (
      permissionRetentionRank[node.retention] >
      permissionRetentionRank[capability.dataBoundary.retention]
    ) {
      return {
        reason: "node_retention_exceeds_capability_boundary",
        constraints: [
          "capability-retention-boundary-must-be-respected",
          "fail-closed",
          "no-execution",
        ],
      };
    }

    if (!isImpactSuperset(node.impacts, capability.impacts)) {
      return {
        reason: "node_impacts_understate_capability_impacts",
        constraints: [
          "task-node-impacts-must-not-understate-capability-impacts",
          "fail-closed",
          "no-execution",
        ],
      };
    }

    if (
      capability.policy.requiresConfirmation &&
      outcomeRank[node.policy.requiredOutcome] < outcomeRank.requires_confirmation
    ) {
      return {
        reason: "node_policy_outcome_understates_capability_policy",
        constraints: [
          "task-node-policy-outcome-must-respect-capability-policy-floor",
          "fail-closed",
          "no-execution",
        ],
      };
    }

    return undefined;
  }

  private async routeNodeDryRun(
    node: TaskNode,
  ): Promise<TaskNodeDryRunResult> {
    try {
      const routeResult = await this.router.route(
        node.action,
        policyEvaluationFor(node),
      );
      const status = mapRouteStatus(routeResult.status);
      const constraints =
        status === "review_required"
          ? [...routeResult.policyDecision.constraints, "review-required"]
          : [...routeResult.policyDecision.constraints];

      return {
        nodeId: node.id,
        actionId: node.action.actionId,
        capabilityId: node.capability.capabilityId,
        status,
        reason:
          status === "dry_run"
            ? routeResult.summary
            : routeResult.policyDecision.reason,
        constraints,
        recordedAt: routeResult.recordedAt,
        policyEvaluationRequired: true,
        executed: false,
        performedEffects: 0,
        routeResult,
        policyDecision: routeResult.policyDecision,
        gateDecision: routeResult.gateDecision,
      };
    } catch {
      return blockedNodeResult(
        node,
        "router_dry_run_failed",
        ["dry-run-router-required", "fail-closed", "no-execution"],
        this.now(),
      );
    }
  }

  private blockGraph(
    plan: TaskGraphPlan,
    reason: string,
    constraints: readonly string[],
    startedAt: string,
  ): TaskGraphDryRunResult {
    const nodeResults = plan.nodes.map((node) =>
      blockedNodeResult(node, reason, constraints, this.now()),
    );

    return graphResult(plan.id, nodeResults, startedAt, this.now());
  }
}

function createTaskNode(input: TaskNodeInput): TaskNode {
  const action = createActionProposal(input.action);
  const policy = createTaskNodePolicyMetadata(input.policy);

  return {
    id: input.id,
    label: input.label,
    capability: {
      capabilityId: input.capabilityId,
      providerNeutral: true,
      executionMode: "dry_run_only",
      realExecutionAvailable: false,
      actionKind: action.kind as ActionKind,
      actionType: action.type,
      scope: action.scope as PermissionScope,
      riskFloor: policy.risk,
    },
    action,
    policy,
    policyEvaluationRequired: true,
    executed: false,
    sensitivity: input.sensitivity,
    dataBoundary: input.dataBoundary,
    retention: input.retention,
    impacts: [...input.impacts],
    permissionGrants: [...input.permissionGrants],
    ...(input.confirmationReceipts === undefined
      ? {}
      : { confirmationReceipts: [...input.confirmationReceipts] }),
  };
}

function policyEvaluationFor(node: TaskNode): PolicyGateEvaluation {
  return {
    sensitivity: node.sensitivity,
    dataBoundary: node.dataBoundary,
    retention: node.retention,
    impacts: [...node.impacts],
    permissionGrants: [...node.permissionGrants],
    ...(node.confirmationReceipts === undefined
      ? {}
      : { confirmationReceipts: [...node.confirmationReceipts] }),
  };
}

function mapRouteStatus(status: RouteActionResult["status"]): TaskNodeDryRunStatus {
  if (status === "requires_confirmation") {
    return "review_required";
  }

  return status;
}

function blockedNodeResult(
  node: TaskNode,
  reason: string,
  constraints: readonly string[],
  recordedAt: string,
  blockedByNodeIds: readonly string[] = [],
): TaskNodeDryRunResult {
  return {
    nodeId: node.id,
    actionId: node.action.actionId,
    capabilityId: node.capability.capabilityId,
    status: "blocked",
    reason,
    constraints: [...constraints],
    recordedAt,
    policyEvaluationRequired: true,
    executed: false,
    performedEffects: 0,
    ...(blockedByNodeIds.length === 0
      ? {}
      : { blockedByNodeIds: [...blockedByNodeIds] }),
  };
}

function graphResult(
  graphId: string,
  nodeResults: readonly TaskNodeDryRunResult[],
  startedAt: string,
  completedAt: string,
): TaskGraphDryRunResult {
  const blockedNodeIds = nodeResults
    .filter((result) => result.status === "blocked")
    .map((result) => result.nodeId);
  const reviewRequiredNodeIds = nodeResults
    .filter((result) => result.status === "review_required")
    .map((result) => result.nodeId);
  const status =
    blockedNodeIds.length > 0
      ? "blocked"
      : reviewRequiredNodeIds.length > 0
        ? "review_required"
        : "dry_run";

  return {
    graphId,
    status,
    reason: graphReason(status),
    startedAt,
    completedAt,
    executionMode: "dry_run",
    policyEvaluationRequired: true,
    executed: false,
    performedEffects: 0,
    nodeResults: [...nodeResults],
    blockedNodeIds,
    reviewRequiredNodeIds,
  };
}

function graphReason(status: TaskGraphDryRunStatus): string {
  if (status === "blocked") {
    return "One or more task graph nodes failed closed before execution.";
  }

  if (status === "review_required") {
    return "One or more task graph nodes require explicit review before any future execution.";
  }

  return "Task graph dry run completed without executing any node.";
}

function hasPolicyContext(node: TaskNode): boolean {
  return (
    node.sensitivity !== undefined &&
    node.dataBoundary !== undefined &&
    node.retention !== undefined &&
    Array.isArray(node.impacts) &&
    Array.isArray(node.permissionGrants) &&
    (node.confirmationReceipts === undefined ||
      Array.isArray(node.confirmationReceipts))
  );
}

function isDryRunNodeCapability(node: TaskNode): boolean {
  return (
    node.capability.providerNeutral === true &&
    node.capability.executionMode === "dry_run_only" &&
    node.capability.realExecutionAvailable === false
  );
}

function isDryRunCapabilityContract(
  capability: TaskCapabilityContract,
): boolean {
  return (
    capability.policyEvaluationRequired === true &&
    capability.executionMode === "dry_run_only" &&
    capability.realExecutionAvailable === false
  );
}

function sameImpacts(
  first: readonly ActionImpact[],
  second: readonly ActionImpact[],
): boolean {
  return (
    first.length === second.length &&
    first.every((impact) => second.includes(impact))
  );
}

function isImpactSuperset(
  candidate: readonly ActionImpact[],
  floor: readonly ActionImpact[],
): boolean {
  return floor.every((impact) => candidate.includes(impact));
}

function orderTaskNodes(plan: TaskGraphPlan): GraphOrderResult {
  const nodeById = new Map<string, TaskNode>();
  const dependenciesByNodeId = new Map<string, Set<string>>();
  const dependentsByNodeId = new Map<string, string[]>();

  for (const node of plan.nodes) {
    if (node.id.trim().length === 0 || nodeById.has(node.id)) {
      return {
        ok: false,
        reason: "invalid_or_duplicate_node_id",
        constraints: ["valid-unique-node-ids-required", "fail-closed"],
      };
    }

    nodeById.set(node.id, node);
    dependenciesByNodeId.set(node.id, new Set());
    dependentsByNodeId.set(node.id, []);
  }

  for (const edge of plan.edges) {
    if (edge.kind !== "depends_on") {
      return {
        ok: false,
        reason: "unsupported_edge_kind",
        constraints: ["dependency-edges-only", "fail-closed"],
      };
    }

    if (!nodeById.has(edge.from) || !nodeById.has(edge.to)) {
      return {
        ok: false,
        reason: "edge_references_unknown_node",
        constraints: ["edges-must-reference-known-nodes", "fail-closed"],
      };
    }

    dependenciesByNodeId.get(edge.to)?.add(edge.from);
    dependentsByNodeId.get(edge.from)?.push(edge.to);
  }

  const ready = plan.nodes.filter(
    (node) => dependenciesByNodeId.get(node.id)?.size === 0,
  );
  const orderedNodes: TaskNode[] = [];

  while (ready.length > 0) {
    const node = ready.shift();

    if (node === undefined) {
      break;
    }

    orderedNodes.push(node);

    for (const dependentId of dependentsByNodeId.get(node.id) ?? []) {
      const dependencies = dependenciesByNodeId.get(dependentId);
      dependencies?.delete(node.id);

      if (dependencies?.size === 0) {
        const dependent = nodeById.get(dependentId);
        if (dependent !== undefined) {
          ready.push(dependent);
        }
      }
    }
  }

  if (orderedNodes.length !== plan.nodes.length) {
    return {
      ok: false,
      reason: "cyclic_task_graph",
      constraints: ["acyclic-task-graph-required", "fail-closed"],
    };
  }

  return { ok: true, nodes: orderedNodes };
}

function dependenciesFor(plan: TaskGraphPlan, nodeId: string): readonly string[] {
  return plan.edges
    .filter((edge) => edge.to === nodeId)
    .map((edge) => edge.from);
}
