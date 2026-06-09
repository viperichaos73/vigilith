export const runtimeReadinessDashboardCapabilities = [
  "real_sensing",
  "model_invocation",
  "adapter_io",
  "persistent_memory",
  "action_execution",
] as const;

export type RuntimeReadinessDashboardCapability =
  (typeof runtimeReadinessDashboardCapabilities)[number];

export type RuntimeReadinessDashboardStatus =
  | "unavailable"
  | "blocked"
  | "paused"
  | "revoked"
  | "ready";

export type RuntimeReadinessDashboardBlockReason =
  | "capability_unavailable"
  | "requirements_missing"
  | "policy_blocked"
  | "runtime_paused"
  | "permission_revoked";

export type RuntimeReadinessDashboardRequirementStage =
  | "implementation"
  | "permission"
  | "policy"
  | "audit"
  | "retention"
  | "visible_control"
  | "test"
  | "documentation";

export type RuntimeReadinessDashboardRequirementCategory =
  | "missing_requirement"
  | "visible_control"
  | "policy"
  | "audit"
  | "retention";

export type RuntimeReadinessDashboardStopReason =
  | "pause"
  | "revoke"
  | "blocked";

export interface RuntimeReadinessDashboardSourceRequirement {
  readonly id: string;
  readonly summary: string;
}

export interface RuntimeReadinessDashboardSourceMissingRequirement
  extends RuntimeReadinessDashboardSourceRequirement {
  readonly stage: RuntimeReadinessDashboardRequirementStage;
}

export interface RuntimeReadinessDashboardSourceBoundary {
  readonly desktopFrameworkApiConnected: boolean;
  readonly osApiConnected: boolean;
  readonly sensorApiConnected: boolean;
  readonly actionExecutorConnected: boolean;
}

export interface RuntimeReadinessDashboardSourceGate {
  readonly capability: RuntimeReadinessDashboardCapability;
  readonly label: string;
  readonly readinessStatus: RuntimeReadinessDashboardStatus;
  readonly canAcceptFutureWork: boolean;
  readonly blockReasons: readonly RuntimeReadinessDashboardBlockReason[];
  readonly missingRequirements: readonly RuntimeReadinessDashboardSourceMissingRequirement[];
  readonly visibleControlsRequired: readonly RuntimeReadinessDashboardSourceRequirement[];
  readonly policyRequirements: readonly RuntimeReadinessDashboardSourceRequirement[];
  readonly auditRequirements: readonly RuntimeReadinessDashboardSourceRequirement[];
  readonly retentionRequirements: readonly RuntimeReadinessDashboardSourceRequirement[];
  readonly runtimeApiBoundary: RuntimeReadinessDashboardSourceBoundary;
  readonly summary: string;
}

export interface RuntimeReadinessDashboardSourceModel {
  readonly kind: "runtime_readiness_gates";
  readonly gates: Readonly<
    Record<RuntimeReadinessDashboardCapability, RuntimeReadinessDashboardSourceGate>
  >;
  readonly canAcceptFutureWork: boolean;
  readonly runtimeApiBoundary: RuntimeReadinessDashboardSourceBoundary;
  readonly summary: string;
}

export interface RuntimeReadinessDashboardRequirementViewModel {
  readonly id: string;
  readonly category: RuntimeReadinessDashboardRequirementCategory;
  readonly stage: RuntimeReadinessDashboardRequirementStage;
  readonly summary: string;
}

export interface RuntimeReadinessDashboardGateViewModel {
  readonly kind: "runtime_readiness_dashboard_gate";
  readonly capability: RuntimeReadinessDashboardCapability;
  readonly label: string;
  readonly readinessStatus: RuntimeReadinessDashboardStatus;
  readonly canAcceptFutureWork: boolean;
  readonly blockReasons: readonly RuntimeReadinessDashboardBlockReason[];
  readonly missingRequirements: readonly RuntimeReadinessDashboardRequirementViewModel[];
  readonly visibleControls: readonly RuntimeReadinessDashboardRequirementViewModel[];
  readonly policyRequirements: readonly RuntimeReadinessDashboardRequirementViewModel[];
  readonly auditRequirements: readonly RuntimeReadinessDashboardRequirementViewModel[];
  readonly retentionRequirements: readonly RuntimeReadinessDashboardRequirementViewModel[];
  readonly summary: string;
}

export interface RuntimeReadinessDashboardBoundaryViewModel {
  readonly providerNeutral: true;
  readonly localOnly: true;
  readonly desktopFrameworkConnected: false;
  readonly operatingSystemConnected: false;
  readonly sensorConnected: false;
  readonly actionExecutorConnected: false;
  readonly realCapabilityConnected: false;
  readonly remoteTransmissionAllowed: false;
  readonly sensitivePersistenceAllowed: false;
  readonly summary: string;
}

export interface RuntimeReadinessDashboardGateStopStateViewModel {
  readonly capability: RuntimeReadinessDashboardCapability;
  readonly label: string;
  readonly readinessStatus: RuntimeReadinessDashboardStatus;
  readonly canAcceptFutureWork: false;
}

export interface RuntimeReadinessDashboardFailClosedStateViewModel {
  readonly reason: RuntimeReadinessDashboardStopReason;
  readonly readinessStatus: RuntimeReadinessDashboardStatus;
  readonly canAcceptFutureWork: false;
  readonly gateStates: readonly RuntimeReadinessDashboardGateStopStateViewModel[];
  readonly summary: string;
}

export interface RuntimeReadinessDashboardViewModel {
  readonly kind: "runtime_readiness_dashboard";
  readonly title: string;
  readonly sourceModelKind: "runtime_readiness_gates";
  readonly providerNeutral: true;
  readonly staticRendererOnly: true;
  readonly localOnly: true;
  readonly canAcceptFutureWork: boolean;
  readonly gateCount: 5;
  readonly unavailableGateCount: number;
  readonly blockedGateCount: number;
  readonly pausedGateCount: number;
  readonly revokedGateCount: number;
  readonly readyGateCount: number;
  readonly boundary: RuntimeReadinessDashboardBoundaryViewModel;
  readonly gates: readonly RuntimeReadinessDashboardGateViewModel[];
  readonly failClosedStates: readonly RuntimeReadinessDashboardFailClosedStateViewModel[];
  readonly summary: string;
  readonly sourceSummary: string;
}

export interface CreateRuntimeReadinessDashboardViewModelOptions {
  readonly title?: string;
}

const htmlEscapePattern = /[&<>"']/g;
const htmlEscapes: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const stopReasons = ["pause", "revoke", "blocked"] as const;

export function createRuntimeReadinessDashboardViewModel(
  sourceModel: RuntimeReadinessDashboardSourceModel,
  options: CreateRuntimeReadinessDashboardViewModelOptions = {},
): RuntimeReadinessDashboardViewModel {
  const gates = runtimeReadinessDashboardCapabilities.map((capability) =>
    createGateViewModel(sourceModel.gates[capability]),
  );
  const canAcceptFutureWork =
    sourceModel.canAcceptFutureWork === true &&
    gates.every((gate) => gate.canAcceptFutureWork);

  return {
    kind: "runtime_readiness_dashboard",
    title: options.title ?? "Runtime readiness dashboard",
    sourceModelKind: sourceModel.kind,
    providerNeutral: true,
    staticRendererOnly: true,
    localOnly: true,
    canAcceptFutureWork,
    gateCount: runtimeReadinessDashboardCapabilities.length,
    unavailableGateCount: countGates(gates, "unavailable"),
    blockedGateCount: countGates(gates, "blocked"),
    pausedGateCount: countGates(gates, "paused"),
    revokedGateCount: countGates(gates, "revoked"),
    readyGateCount: countGates(gates, "ready"),
    boundary: createBoundaryViewModel(sourceModel.runtimeApiBoundary),
    gates,
    failClosedStates: stopReasons.map((reason) =>
      createFailClosedState(reason, gates),
    ),
    summary: canAcceptFutureWork
      ? "All runtime readiness gates can accept future work within documented provider-neutral controls."
      : "Runtime readiness is blocked by default until every gate satisfies missing requirements, visible controls, policy, audit, and retention obligations.",
    sourceSummary: sourceModel.summary,
  };
}

export function renderRuntimeReadinessDashboardHtml(
  model: RuntimeReadinessDashboardViewModel,
): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Vigilith Runtime Readiness Dashboard</title>
  <style>
    :root {
      color-scheme: light;
      --background: #f5f7f6;
      --surface: #ffffff;
      --surface-muted: #eef2f0;
      --text: #17211f;
      --muted: #61706a;
      --line: #d9e0dc;
      --green: #0f766e;
      --green-soft: #dff5ee;
      --red: #b91c1c;
      --red-soft: #fee2e2;
      --amber: #a16207;
      --amber-soft: #fef3c7;
      --blue: #1d4ed8;
      --blue-soft: #dbeafe;
      --violet: #6d28d9;
      --violet-soft: #ede9fe;
      font-family:
        Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
        "Segoe UI", sans-serif;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background: var(--background);
      color: var(--text);
    }

    .page {
      width: min(1220px, calc(100% - 32px));
      margin: 0 auto;
      padding: 24px 0 40px;
    }

    .topbar {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 16px;
      align-items: start;
      margin-bottom: 18px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--line);
    }

    h1,
    h2,
    h3,
    p,
    dl,
    dd {
      margin: 0;
    }

    h1 {
      font-size: clamp(1.55rem, 4vw, 2.2rem);
      line-height: 1.1;
      font-weight: 760;
    }

    h2 {
      font-size: 1rem;
      line-height: 1.2;
      font-weight: 730;
    }

    h3 {
      font-size: 0.88rem;
      line-height: 1.25;
      font-weight: 720;
    }

    code {
      font-family:
        "SFMono-Regular", Consolas, "Liberation Mono", monospace;
      font-size: 0.92em;
    }

    .subtitle,
    .summary {
      color: var(--muted);
      line-height: 1.5;
    }

    .subtitle {
      max-width: 820px;
      margin-top: 8px;
    }

    .badge-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }

    .badge {
      display: inline-flex;
      min-height: 28px;
      align-items: center;
      border: 1px solid var(--line);
      border-radius: 999px;
      padding: 4px 10px;
      background: var(--surface);
      color: var(--text);
      font-size: 0.78rem;
      font-weight: 700;
      white-space: nowrap;
    }

    .badge.safe {
      border-color: #99d9c8;
      background: var(--green-soft);
      color: var(--green);
    }

    .badge.blocked {
      border-color: #fecaca;
      background: var(--red-soft);
      color: var(--red);
    }

    .badge.review {
      border-color: #f8d47b;
      background: var(--amber-soft);
      color: var(--amber);
    }

    .badge.neutral {
      border-color: #c7d2fe;
      background: var(--blue-soft);
      color: var(--blue);
    }

    .overview,
    .boundary,
    .fail-closed,
    .gate-list {
      display: grid;
      gap: 14px;
      margin-bottom: 18px;
    }

    .overview-grid,
    .boundary-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 1px;
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--line);
    }

    .overview-item,
    .boundary-item {
      min-height: 78px;
      padding: 12px;
      background: var(--surface);
    }

    .overview-item strong,
    .boundary-item strong {
      display: block;
      margin-bottom: 4px;
      font-size: 0.84rem;
    }

    .overview-item span,
    .boundary-item span {
      display: block;
      color: var(--muted);
      font-size: 0.78rem;
      line-height: 1.35;
      overflow-wrap: anywhere;
    }

    .panel,
    .gate {
      border: 1px solid var(--line);
      border-radius: 8px;
      overflow: hidden;
      background: var(--surface);
    }

    .panel-header,
    .gate-header {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px;
      border-bottom: 1px solid var(--line);
      background: #fbfcfb;
    }

    .panel-body,
    .gate-body {
      display: grid;
      gap: 14px;
      padding: 16px;
    }

    .kv {
      display: grid;
      grid-template-columns: minmax(150px, 0.36fr) minmax(0, 1fr);
      border: 1px solid var(--line);
      border-radius: 8px;
      overflow: hidden;
    }

    .kv dt,
    .kv dd {
      padding: 9px 11px;
      border-bottom: 1px solid var(--line);
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .kv dt {
      background: var(--surface-muted);
      color: var(--muted);
      font-size: 0.76rem;
      font-weight: 730;
    }

    .kv dd {
      line-height: 1.42;
    }

    .kv dt:last-of-type,
    .kv dd:last-of-type {
      border-bottom: 0;
    }

    .requirement-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .requirement-group {
      display: grid;
      gap: 8px;
      align-content: start;
      min-width: 0;
    }

    .requirement-list,
    .stop-list {
      display: grid;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .requirement-list li,
    .stop-list li {
      padding: 10px 12px;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: #fbfcfb;
      line-height: 1.42;
    }

    .requirement-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 6px;
    }

    .requirement-id {
      color: var(--muted);
      font-size: 0.76rem;
      overflow-wrap: anywhere;
    }

    .stop-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }

    .stop-state {
      display: grid;
      gap: 10px;
      min-width: 0;
      padding: 12px;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: #fbfcfb;
    }

    .footer-note {
      margin-top: 18px;
      color: var(--muted);
      font-size: 0.86rem;
      line-height: 1.5;
    }

    @media (max-width: 920px) {
      .topbar,
      .overview-grid,
      .boundary-grid,
      .requirement-grid,
      .stop-grid {
        grid-template-columns: 1fr;
      }

      .kv {
        grid-template-columns: 1fr;
      }

      .kv dt {
        border-bottom: 0;
        padding-bottom: 3px;
      }

      .kv dd {
        padding-top: 3px;
      }
    }
  </style>
</head>
<body>
  <main class="page">
    <header class="topbar">
      <div>
        <h1>${escapeHtml(model.title)}</h1>
        <p class="subtitle">${escapeHtml(model.summary)} This static page renders provider-neutral readiness gates produced from <code>createRuntimeReadinessGates()</code>; it has no sensing, no adapter, no model, no execution, and no real capability connected. It is a dry-run readiness view only, and approval does not execute.</p>
      </div>
      <div class="badge-row" aria-label="Readiness summary">
        ${badge(model.providerNeutral ? "provider-neutral" : "provider-specific", "safe")}
        ${badge(model.staticRendererOnly ? "static renderer" : "live renderer", "safe")}
        ${badge(
          model.canAcceptFutureWork
            ? "future work accepted"
            : "future work blocked",
          model.canAcceptFutureWork ? "safe" : "blocked",
        )}
      </div>
    </header>

    <section class="overview" aria-label="Readiness overview">
      <div class="overview-grid">
        <div class="overview-item">
          <strong>source model</strong>
          <span>${escapeHtml(model.sourceModelKind)}</span>
        </div>
        <div class="overview-item">
          <strong>gate count</strong>
          <span>${escapeHtml(String(model.gateCount))} required categories</span>
        </div>
        <div class="overview-item">
          <strong>canAcceptFutureWork</strong>
          <span>${escapeHtml(String(model.canAcceptFutureWork))}</span>
        </div>
        <div class="overview-item">
          <strong>blocked by default</strong>
          <span>${escapeHtml(model.sourceSummary)}</span>
        </div>
      </div>
      ${kv([
        ["ready gates", String(model.readyGateCount)],
        ["unavailable gates", String(model.unavailableGateCount)],
        ["blocked gates", String(model.blockedGateCount)],
        ["paused gates", String(model.pausedGateCount)],
        ["revoked gates", String(model.revokedGateCount)],
      ])}
    </section>

    <section class="boundary" aria-label="Runtime boundary">
      <div class="panel">
        <div class="panel-header">
          <h2>Provider-neutral runtime boundary</h2>
          <div class="badge-row">
            ${badge("local only", "safe")}
            ${badge("no real capability connected", "blocked")}
          </div>
        </div>
        <div class="panel-body">
          <p class="summary">${escapeHtml(model.boundary.summary)}</p>
          <div class="boundary-grid">
            <div class="boundary-item">
              <strong>desktop framework connected</strong>
              <span>${escapeHtml(String(model.boundary.desktopFrameworkConnected))}</span>
            </div>
            <div class="boundary-item">
              <strong>operating system connected</strong>
              <span>${escapeHtml(String(model.boundary.operatingSystemConnected))}</span>
            </div>
            <div class="boundary-item">
              <strong>sensor connected</strong>
              <span>${escapeHtml(String(model.boundary.sensorConnected))}</span>
            </div>
            <div class="boundary-item">
              <strong>action executor connected</strong>
              <span>${escapeHtml(String(model.boundary.actionExecutorConnected))}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="fail-closed" aria-label="Fail closed states">
      <div class="panel">
        <div class="panel-header">
          <h2>Pause, revoke, and blocked fail closed</h2>
          <div class="badge-row">${badge("canAcceptFutureWork false", "blocked")}</div>
        </div>
        <div class="panel-body">
          <p class="summary">These stop states are display contracts for future runtime owners. Each one keeps every readiness gate closed until a policy-controlled runtime explicitly restores eligibility.</p>
          <div class="stop-grid">
            ${model.failClosedStates.map(renderFailClosedState).join("")}
          </div>
        </div>
      </div>
    </section>

    <section class="gate-list" aria-label="Readiness gates">
      ${model.gates.map(renderGate).join("")}
    </section>

    <p class="footer-note">Development fixture rendered from <code>@vigilith/ui</code>. Opening this file does not request permissions, start collection, call a provider, transmit data, persist sensitive content, create confirmation receipts, or execute actions.</p>
  </main>
</body>
</html>
`;
}

function createGateViewModel(
  gate: RuntimeReadinessDashboardSourceGate,
): RuntimeReadinessDashboardGateViewModel {
  const missingRequirements = gate.missingRequirements.map((requirement) => ({
    id: requirement.id,
    category: "missing_requirement" as const,
    stage: requirement.stage,
    summary: requirement.summary,
  }));
  const blockReasons = resolveBlockReasons(gate, missingRequirements);
  const canAcceptFutureWork =
    gate.readinessStatus === "ready" &&
    gate.canAcceptFutureWork === true &&
    blockReasons.length === 0 &&
    missingRequirements.length === 0;

  return {
    kind: "runtime_readiness_dashboard_gate",
    capability: gate.capability,
    label: gate.label,
    readinessStatus: gate.readinessStatus,
    canAcceptFutureWork,
    blockReasons,
    missingRequirements,
    visibleControls: gate.visibleControlsRequired.map((requirement) =>
      createRequirementViewModel(requirement, "visible_control", "visible_control"),
    ),
    policyRequirements: gate.policyRequirements.map((requirement) =>
      createRequirementViewModel(requirement, "policy", "policy"),
    ),
    auditRequirements: gate.auditRequirements.map((requirement) =>
      createRequirementViewModel(requirement, "audit", "audit"),
    ),
    retentionRequirements: gate.retentionRequirements.map((requirement) =>
      createRequirementViewModel(requirement, "retention", "retention"),
    ),
    summary: canAcceptFutureWork
      ? gate.summary
      : `${gate.summary} Future work remains unavailable through the dashboard until the runtime owner satisfies and documents this gate.`,
  };
}

function createRequirementViewModel(
  requirement: RuntimeReadinessDashboardSourceRequirement,
  category: RuntimeReadinessDashboardRequirementCategory,
  stage: RuntimeReadinessDashboardRequirementStage,
): RuntimeReadinessDashboardRequirementViewModel {
  return {
    id: requirement.id,
    category,
    stage,
    summary: requirement.summary,
  };
}

function createBoundaryViewModel(
  _sourceBoundary: RuntimeReadinessDashboardSourceBoundary,
): RuntimeReadinessDashboardBoundaryViewModel {
  return {
    providerNeutral: true,
    localOnly: true,
    desktopFrameworkConnected: false,
    operatingSystemConnected: false,
    sensorConnected: false,
    actionExecutorConnected: false,
    realCapabilityConnected: false,
    remoteTransmissionAllowed: false,
    sensitivePersistenceAllowed: false,
    summary:
      "The dashboard is a provider-neutral readiness view. It exposes requirements and fail-closed status only; no desktop framework, operating system, sensor, executor, provider, adapter, or memory capability is connected.",
  };
}

function createFailClosedState(
  reason: RuntimeReadinessDashboardStopReason,
  gates: readonly RuntimeReadinessDashboardGateViewModel[],
): RuntimeReadinessDashboardFailClosedStateViewModel {
  const readinessStatus = stopReasonToReadinessStatus(reason);

  return {
    reason,
    readinessStatus,
    canAcceptFutureWork: false,
    gateStates: gates.map((gate) => ({
      capability: gate.capability,
      label: gate.label,
      readinessStatus,
      canAcceptFutureWork: false,
    })),
    summary: `${reason} fail closed: every runtime readiness gate reports ${readinessStatus} and canAcceptFutureWork false.`,
  };
}

function resolveBlockReasons(
  gate: RuntimeReadinessDashboardSourceGate,
  missingRequirements: readonly RuntimeReadinessDashboardRequirementViewModel[],
): readonly RuntimeReadinessDashboardBlockReason[] {
  const reasons: RuntimeReadinessDashboardBlockReason[] = [
    ...gate.blockReasons,
  ];

  if (gate.readinessStatus === "unavailable") {
    reasons.push("capability_unavailable");
  }
  if (gate.readinessStatus === "blocked") {
    reasons.push("policy_blocked");
  }
  if (gate.readinessStatus === "paused") {
    reasons.push("runtime_paused");
  }
  if (gate.readinessStatus === "revoked") {
    reasons.push("permission_revoked");
  }
  if (missingRequirements.length > 0) {
    reasons.push("requirements_missing");
  }

  return [...new Set(reasons)];
}

function stopReasonToReadinessStatus(
  reason: RuntimeReadinessDashboardStopReason,
): RuntimeReadinessDashboardStatus {
  if (reason === "pause") {
    return "paused";
  }
  if (reason === "revoke") {
    return "revoked";
  }
  return "blocked";
}

function countGates(
  gates: readonly RuntimeReadinessDashboardGateViewModel[],
  readinessStatus: RuntimeReadinessDashboardStatus,
): number {
  return gates.filter((gate) => gate.readinessStatus === readinessStatus).length;
}

function renderGate(gate: RuntimeReadinessDashboardGateViewModel): string {
  return `<article class="gate" aria-label="${escapeHtml(gate.label)}">
    <div class="gate-header">
      <div>
        <h2>${escapeHtml(gate.label)}</h2>
        <p class="summary"><code>${escapeHtml(gate.capability)}</code></p>
      </div>
      <div class="badge-row">
        ${badge(gate.readinessStatus, toneForStatus(gate.readinessStatus))}
        ${badge(
          `canAcceptFutureWork ${String(gate.canAcceptFutureWork)}`,
          gate.canAcceptFutureWork ? "safe" : "blocked",
        )}
      </div>
    </div>
    <div class="gate-body">
      <p class="summary">${escapeHtml(gate.summary)}</p>
      ${kv([
        ["readinessStatus", gate.readinessStatus],
        ["canAcceptFutureWork", String(gate.canAcceptFutureWork)],
        ["block reasons", joinOrNone(gate.blockReasons)],
      ])}
      <div class="requirement-grid">
        ${renderRequirementGroup("missing requirements", gate.missingRequirements)}
        ${renderRequirementGroup("visible controls", gate.visibleControls)}
        ${renderRequirementGroup("policy requirements", gate.policyRequirements)}
        ${renderRequirementGroup("audit requirements", gate.auditRequirements)}
        ${renderRequirementGroup("retention requirements", gate.retentionRequirements)}
      </div>
    </div>
  </article>`;
}

function renderRequirementGroup(
  title: string,
  requirements: readonly RuntimeReadinessDashboardRequirementViewModel[],
): string {
  return `<section class="requirement-group" aria-label="${escapeHtml(title)}">
    <h3>${escapeHtml(title)}</h3>
    <ul class="requirement-list">
      ${requirements.map(renderRequirement).join("")}
    </ul>
  </section>`;
}

function renderRequirement(
  requirement: RuntimeReadinessDashboardRequirementViewModel,
): string {
  return `<li>
    <div class="requirement-meta">
      ${badge(requirement.stage, "neutral")}
      ${badge(formatLabel(requirement.category), "review")}
    </div>
    <div class="requirement-id">${escapeHtml(requirement.id)}</div>
    <p>${escapeHtml(requirement.summary)}</p>
  </li>`;
}

function renderFailClosedState(
  state: RuntimeReadinessDashboardFailClosedStateViewModel,
): string {
  return `<section class="stop-state" aria-label="${escapeHtml(state.reason)} fail closed">
    <div class="badge-row">
      ${badge(`${state.reason} fail closed`, "blocked")}
      ${badge(state.readinessStatus, "review")}
    </div>
    <p class="summary">${escapeHtml(state.summary)}</p>
    ${kv([
      ["reason", state.reason],
      ["readinessStatus", state.readinessStatus],
      ["canAcceptFutureWork", String(state.canAcceptFutureWork)],
    ])}
    <ul class="stop-list">
      ${state.gateStates
        .map(
          (gateState) =>
            `<li><code>${escapeHtml(gateState.capability)}</code>: ${escapeHtml(gateState.readinessStatus)} / canAcceptFutureWork ${escapeHtml(String(gateState.canAcceptFutureWork))}</li>`,
        )
        .join("")}
    </ul>
  </section>`;
}

function kv(rows: readonly (readonly [label: string, value: string])[]): string {
  return `<dl class="kv">${rows
    .map(
      ([label, value]) =>
        `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`,
    )
    .join("")}</dl>`;
}

function badge(label: string, tone: "safe" | "blocked" | "review" | "neutral"): string {
  return `<span class="badge ${tone}">${escapeHtml(label)}</span>`;
}

function toneForStatus(
  status: RuntimeReadinessDashboardStatus,
): "safe" | "blocked" | "review" | "neutral" {
  if (status === "ready") {
    return "safe";
  }
  if (status === "unavailable" || status === "blocked") {
    return "blocked";
  }
  if (status === "paused" || status === "revoked") {
    return "review";
  }
  return "neutral";
}

function joinOrNone(items: readonly string[]): string {
  return items.length > 0 ? items.join(", ") : "none";
}

function formatLabel(value: string): string {
  return value.replaceAll("_", " ");
}

function escapeHtml(value: string): string {
  return value.replace(htmlEscapePattern, (match) => htmlEscapes[match] ?? match);
}
