import type {
  AgentKernelCapabilityLookupModel,
  AgentKernelInspectorModel,
  AgentKernelInspectorReviewControlModel,
  AgentKernelPlanPolicyRequirementModel,
  AgentKernelPlanStepModel,
  AgentKernelRequiredCapabilityModel,
  AgentKernelRuntimeAuditTraceTimelineItemModel,
  AgentKernelTaskGraphNodeModel,
  AuditOutcome,
  ModelInvocationPreviewAuditModel,
  ModelInvocationPreviewStatus,
  PolicyOutcome,
  UiRiskLevel,
} from "./view-models.js";

type InspectorBadgeTone = "neutral" | "safe" | "review" | "blocked" | "dry-run";

const htmlEscapePattern = /[&<>"']/g;
const htmlEscapes: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function renderAgentKernelInspectorHtml(
  model: AgentKernelInspectorModel,
): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Vigilith Agent Kernel Inspector</title>
  <style>
    :root {
      color-scheme: light;
      --background: #f7f4ec;
      --surface: #fffdf8;
      --surface-muted: #efe6d6;
      --text: #211b13;
      --muted: #6f6255;
      --line: #dfd3bf;
      --green: #166534;
      --green-soft: #dcfce7;
      --amber: #a16207;
      --amber-soft: #fef3c7;
      --red: #b91c1c;
      --red-soft: #fee2e2;
      --blue: #1d4ed8;
      --blue-soft: #dbeafe;
      font-family:
        "Avenir Next", Avenir, "Trebuchet MS", "Segoe UI", sans-serif;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background:
        radial-gradient(circle at 14% 10%, rgba(244, 180, 92, 0.22), transparent 32rem),
        linear-gradient(135deg, #f7f4ec 0%, #efe7d7 100%);
      color: var(--text);
    }

    button {
      font: inherit;
    }

    .page {
      width: min(1220px, calc(100% - 32px));
      margin: 0 auto;
      padding: 26px 0 42px;
    }

    .hero {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 18px;
      align-items: start;
      margin-bottom: 18px;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--line);
    }

    h1,
    h2,
    h3,
    p {
      margin: 0;
    }

    h1 {
      max-width: 820px;
      font-size: clamp(1.7rem, 4vw, 2.5rem);
      line-height: 1.05;
      font-weight: 800;
      letter-spacing: -0.03em;
    }

    h2 {
      font-size: 1rem;
      line-height: 1.25;
      font-weight: 760;
    }

    h3 {
      font-size: 0.92rem;
      line-height: 1.25;
      font-weight: 730;
    }

    code {
      border-radius: 6px;
      padding: 1px 5px;
      background: var(--surface-muted);
      font-family: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
      font-size: 0.88em;
    }

    .subtitle {
      margin-top: 9px;
      max-width: 880px;
      color: var(--muted);
      line-height: 1.58;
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
      border-radius: 999px;
      border: 1px solid var(--line);
      padding: 4px 10px;
      background: var(--surface);
      color: var(--text);
      font-size: 0.78rem;
      font-weight: 720;
      white-space: nowrap;
    }

    .badge.safe {
      border-color: #86efac;
      background: var(--green-soft);
      color: var(--green);
    }

    .badge.review,
    .badge.dry-run {
      border-color: #f1c77c;
      background: var(--amber-soft);
      color: var(--amber);
    }

    .badge.blocked {
      border-color: #fecaca;
      background: var(--red-soft);
      color: var(--red);
    }

    .boundary-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 1px;
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: var(--line);
      margin-bottom: 18px;
    }

    .boundary-card {
      min-height: 78px;
      padding: 12px;
      background: rgba(255, 253, 248, 0.94);
    }

    .boundary-card strong {
      display: block;
      margin-bottom: 5px;
      font-size: 0.86rem;
    }

    .boundary-card span {
      display: block;
      color: var(--muted);
      font-size: 0.78rem;
      line-height: 1.38;
    }

    .grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(340px, 0.9fr);
      gap: 16px;
      align-items: start;
    }

    .column {
      display: grid;
      gap: 16px;
      min-width: 0;
    }

    .panel {
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: 12px;
      background: rgba(255, 253, 248, 0.96);
      box-shadow: 0 18px 40px rgba(72, 58, 37, 0.08);
    }

    .panel-header {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px;
      border-bottom: 1px solid var(--line);
      background: rgba(250, 246, 237, 0.82);
    }

    .panel-body {
      display: grid;
      gap: 14px;
      padding: 16px;
    }

    .summary {
      color: var(--muted);
      line-height: 1.5;
    }

    .kv {
      display: grid;
      grid-template-columns: minmax(136px, 0.42fr) minmax(0, 1fr);
      border: 1px solid var(--line);
      border-radius: 10px;
      overflow: hidden;
    }

    .kv dt,
    .kv dd {
      margin: 0;
      padding: 10px 12px;
      border-bottom: 1px solid var(--line);
      overflow-wrap: anywhere;
    }

    .kv dt {
      background: var(--surface-muted);
      color: var(--muted);
      font-size: 0.76rem;
      font-weight: 760;
      text-transform: uppercase;
    }

    .kv dd {
      line-height: 1.45;
    }

    .kv dt:last-of-type,
    .kv dd:last-of-type {
      border-bottom: 0;
    }

    .table {
      width: 100%;
      border-collapse: collapse;
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: 10px;
      font-size: 0.9rem;
    }

    .table th,
    .table td {
      padding: 10px 12px;
      border-bottom: 1px solid var(--line);
      text-align: left;
      vertical-align: top;
      overflow-wrap: anywhere;
    }

    .table th {
      background: var(--surface-muted);
      color: var(--muted);
      font-size: 0.75rem;
      text-transform: uppercase;
    }

    .table tr:last-child td {
      border-bottom: 0;
    }

    .card-list {
      display: grid;
      gap: 10px;
    }

    .mini-card {
      display: grid;
      gap: 10px;
      padding: 12px;
      border: 1px solid var(--line);
      border-radius: 10px;
      background: #fffaf0;
    }

    .timeline {
      display: grid;
      gap: 0;
      margin: 0;
      padding: 0;
      list-style: none;
      border: 1px solid var(--line);
      border-radius: 10px;
      overflow: hidden;
    }

    .timeline li {
      display: grid;
      grid-template-columns: 124px minmax(0, 1fr);
      gap: 12px;
      padding: 13px 14px;
      border-bottom: 1px solid var(--line);
      background: var(--surface);
    }

    .timeline li:last-child {
      border-bottom: 0;
    }

    .timeline time {
      color: var(--muted);
      font-size: 0.78rem;
      line-height: 1.35;
    }

    .timeline p {
      margin-top: 5px;
      color: var(--muted);
      line-height: 1.45;
    }

    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .control {
      min-height: 36px;
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 8px 12px;
      background: var(--surface-muted);
      color: var(--muted);
      font-weight: 740;
      cursor: not-allowed;
    }

    .control.primary {
      border-color: #86efac;
      background: var(--green-soft);
      color: var(--green);
    }

    .footer-note {
      margin-top: 18px;
      color: var(--muted);
      font-size: 0.86rem;
      line-height: 1.5;
    }

    @media (max-width: 920px) {
      .hero,
      .grid,
      .boundary-grid {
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

      .timeline li {
        grid-template-columns: 1fr;
      }
    }
  </style>
</head>
<body>
  <main class="page">
    <header class="hero">
      <div>
        <h1>${escapeHtml(model.title)}</h1>
        <p class="subtitle">${escapeHtml(model.summary)} This checked-in HTML uses synthetic/dry-run data only: no sensing/no adapter/no model/no execution.</p>
      </div>
      <div class="badge-row" aria-label="Inspector safety state">
        ${badge("synthetic fixtures only", "safe")}
        ${badge("dry-run only", "dry-run")}
        ${badge("approval does not execute", "review")}
      </div>
    </header>

    <section class="boundary-grid" aria-label="Agent kernel inspector safety boundary">
      <div class="boundary-card">
        <strong>synthetic/dry-run data only</strong>
        <span>${escapeHtml(formatLabel(model.source))}</span>
      </div>
      <div class="boundary-card">
        <strong>no sensing</strong>
        <span>Real sensing available: ${escapeHtml(String(model.boundary.realSensingAvailable))}</span>
      </div>
      <div class="boundary-card">
        <strong>no model</strong>
        <span>Model invocation count: ${escapeHtml(String(model.invocationSummary.modelInvocationCount))}</span>
      </div>
      <div class="boundary-card">
        <strong>no adapter</strong>
        <span>Adapter invocation count: ${escapeHtml(String(model.invocationSummary.adapterInvocationCount))}</span>
      </div>
      <div class="boundary-card">
        <strong>no execution</strong>
        <span>Executor invocation count: ${escapeHtml(String(model.invocationSummary.executorInvocationCount))}</span>
      </div>
      <div class="boundary-card">
        <strong>approval does not execute</strong>
        <span>Confirmation receipt created: ${escapeHtml(String(model.boundary.confirmationReceiptCreated))}</span>
      </div>
    </section>

    <div class="grid">
      <div class="column">
        ${renderBoundaryPanel(model)}
        ${renderModelInvocationPreviews(model)}
        ${renderPlannerDraft(model)}
        ${renderCapabilityLookups(model)}
      </div>
      <div class="column">
        ${renderTaskGraph(model)}
        ${renderPolicyDryRun(model)}
        ${renderRuntimeAuditTrace(model)}
        ${renderReviewControls(model)}
      </div>
    </div>

    <p class="footer-note">Development fixture rendered from <code>@vigilith/ui</code>. Opening this file does not request permissions, call a model, connect adapters, sense content, transmit data, persist sensitive content, issue receipts, or execute actions.</p>
  </main>
</body>
</html>
`;
}

function renderBoundaryPanel(model: AgentKernelInspectorModel): string {
  return panel(
    "Inspector boundary",
    `${badge("no sensing", "safe")}${badge("no adapter", "safe")}${badge("no model", "safe")}${badge("no execution", "safe")}`,
    `<p class="summary">${escapeHtml(model.boundary.explanation)}</p>
    ${kv([
      ["Generated at", model.generatedAt],
      ["Data source", formatLabel(model.safetyBoundary.dataSource)],
      ["Dry-run only", String(model.boundary.dryRunOnly)],
      ["Real runner connected", String(model.boundary.realRunnerConnected)],
      ["Remote transmission allowed", String(model.boundary.remoteTransmissionAllowed)],
      ["Sensitive persistence allowed", String(model.boundary.sensitivePersistenceAllowed)],
      ["Approval does not execute", String(model.boundary.approvalDoesNotExecute)],
      ["Route calls", String(model.invocationSummary.routeCalls)],
      ["Model invocation count", String(model.invocationSummary.modelInvocationCount)],
      ["Adapter invocation count", String(model.invocationSummary.adapterInvocationCount)],
      ["Runtime invocation count", String(model.invocationSummary.externalRuntimeInvocationCount)],
      ["Executor invocation count", String(model.invocationSummary.executorInvocationCount)],
    ])}`,
  );
}

function renderModelInvocationPreviews(
  model: AgentKernelInspectorModel,
): string {
  const rows = model.modelInvocationPreviews
    .map(renderModelInvocationPreviewRow)
    .join("");

  return panel(
    "Model invocation preview",
    `${badge("model API disabled/unavailable/awaiting policy/blocked/mock-only", "dry-run")}${badge("API adapter unavailable/disabled", "blocked")}${badge("no API key read", "safe")}${badge("no process.env", "safe")}${badge("no network", "safe")}${badge("no SDK", "safe")}${badge("no model invocation", "safe")}${badge("policy required before invoke", "review")}`,
    `<p class="summary">These provider-neutral rows preview model API disabled, unavailable, awaiting policy, blocked, and mock-only audit states for future adapter target work only. They are not model responses and do not call a provider, expose raw prompts, read credentials, read process.env, open network paths, load SDKs, include full context, create receipts, or produce action effects.</p>
    <table class="table">
      <thead>
        <tr>
          <th>Provider/status</th>
          <th>Adapter/readiness/credential boundary</th>
          <th>Environment/SDK boundary</th>
          <th>Policy/redaction/approval</th>
          <th>Data boundary</th>
          <th>Non-execution proof</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`,
  );
}

function renderModelInvocationPreviewRow(
  preview: ModelInvocationPreviewAuditModel,
): string {
  return `<tr>
    <td>${escapeHtml(preview.providerId)}<br>${badge(formatLabel(preview.status), toneForModelPreviewStatus(preview.status))}<br><span class="summary">${escapeHtml(preview.summary)}</span></td>
    <td>${escapeHtml(`API adapter ${formatLabel(preview.apiBoundary.adapterStatus)}`)}<br>${escapeHtml(`readiness ${formatLabel(preview.apiBoundary.readinessStatus)}`)}<br>${escapeHtml(`credential boundary ${preview.apiBoundary.credentialBoundary}`)}<br>${escapeHtml(`real adapter available: ${String(preview.apiBoundary.realAdapterAvailable)}`)}</td>
    <td>${escapeHtml(`no API key read: ${String(!preview.apiBoundary.apiKeyRead)}`)}<br>${escapeHtml(`no process.env: ${String(!preview.apiBoundary.processEnvRead)}`)}<br>${escapeHtml(`no network: ${String(!preview.apiBoundary.networkAvailable)}`)}<br>${escapeHtml(`networkCalled: ${String(preview.apiBoundary.networkCalled)}`)}<br>${escapeHtml(`no SDK: ${String(!preview.apiBoundary.sdkAvailable && !preview.apiBoundary.sdkLoaded && !preview.apiBoundary.sdkInvoked)}`)}</td>
    <td>${escapeHtml(`policy outcome: ${formatLabel(preview.policyOutcome)}`)}<br>${escapeHtml(`policy required before invoke: ${String(preview.apiBoundary.policyRequiredBeforeInvoke)}`)}<br>${escapeHtml(`redaction: ${formatLabel(preview.redactionStatus)}`)}<br>${escapeHtml(`audit outcome: ${formatLabel(preview.auditOutcome)}`)}<br>${escapeHtml(`approvalDoesNotInvokeModel: ${String(preview.approvalBoundary.approvalDoesNotInvokeModel)}`)}<br>${escapeHtml(`approvalDoesNotExecuteAction: ${String(preview.approvalBoundary.approvalDoesNotExecuteAction)}`)}</td>
    <td>${escapeHtml(`${formatLabel(preview.dataBoundary)} / ${formatLabel(preview.retention)}`)}<br>${escapeHtml(`externalIo: ${String(preview.externalIo)}`)}<br>${escapeHtml(`modelInvocationAvailable: ${String(preview.apiBoundary.modelInvocationAvailable)}`)}</td>
    <td>${escapeHtml(`rawPromptIncluded: ${String(preview.rawPromptIncluded)}, fullContextIncluded: ${String(preview.fullContextIncluded)}, modelInvocationPerformed: ${String(preview.modelInvocationPerformed)}, confirmationReceiptCreated: ${String(preview.confirmationReceiptCreated)}, actionExecuted: ${String(preview.actionExecuted)}, performedEffects: ${String(preview.performedEffects.length)}`)}</td>
  </tr>`;
}

function renderPlannerDraft(model: AgentKernelInspectorModel): string {
  const draft = model.plannerDraft;
  const steps = draft.steps.map(renderPlanStep).join("");
  const capabilities = draft.requiredCapabilities
    .map(renderRequiredCapability)
    .join("");
  const policies = draft.policyRequirements
    .map(renderPlanPolicyRequirement)
    .join("");

  return panel(
    "Planner draft",
    `${badge("plan only", "safe")}${badge(`risk: ${formatLabel(draft.riskSummary.risk)}`, toneForRisk(draft.riskSummary.risk))}`,
    `<p class="summary">${escapeHtml(draft.explanation)}</p>
    ${kv([
      ["Plan id", draft.id],
      ["Created at", draft.createdAt],
      ["Intent", `${draft.intent.mode}: ${draft.intent.summary}`],
      ["Purpose", draft.intent.purpose],
      ["Scope", draft.intent.scope],
      ["Step count", String(draft.riskSummary.stepCount)],
      ["Policy evaluation required", String(draft.riskSummary.policyEvaluationRequired)],
      ["Model invocation allowed", String(draft.boundary.modelInvocationAllowed)],
      ["Adapter invocation allowed", String(draft.boundary.adapterInvocationAllowed)],
      ["Action execution allowed", String(draft.boundary.actionExecutionAllowed)],
    ])}
    <h3>Required capabilities</h3>
    <div class="card-list">${capabilities}</div>
    <h3>Steps</h3>
    <div class="card-list">${steps}</div>
    <h3>Policy requirements</h3>
    <div class="card-list">${policies}</div>`,
  );
}

function renderRequiredCapability(
  capability: AgentKernelRequiredCapabilityModel,
): string {
  return `<section class="mini-card" aria-label="${escapeHtml(capability.id)}">
    <div class="badge-row">
      ${badge("policy required", "review")}
      ${badge(formatLabel(capability.sensitivity), toneForRisk("low"))}
    </div>
    <h3>${escapeHtml(capability.id)}</h3>
    ${kv([
      ["Purpose", capability.purpose],
      ["Scope", capability.scope],
      ["Data boundary", formatLabel(capability.dataBoundary)],
      ["Retention", formatLabel(capability.retention)],
      ["Policy evaluation required", String(capability.policyEvaluationRequired)],
    ])}
  </section>`;
}

function renderPlanStep(step: AgentKernelPlanStepModel): string {
  return `<section class="mini-card" aria-label="${escapeHtml(step.title)}">
    <div class="badge-row">
      ${badge(`step ${String(step.sequence)}`, "neutral")}
      ${badge(`risk: ${formatLabel(step.risk)}`, toneForRisk(step.risk))}
      ${badge("policy gated", "review")}
    </div>
    <h3>${escapeHtml(step.title)}</h3>
    ${kv([
      ["Step id", step.id],
      ["Purpose", step.purpose],
      ["Scope", step.scope],
      ["Sensitivity", formatLabel(step.sensitivity)],
      ["Data boundary", formatLabel(step.dataBoundary)],
      ["Retention", formatLabel(step.retention)],
      ["Impacts", joinOrNone(step.impacts.map(formatLabel))],
      ["Dangerous reasons", joinOrNone(step.dangerousReasons.map(formatLabel))],
      ["Required capabilities", joinOrNone(step.requiredCapabilityIds)],
      ["Policy evaluation required", String(step.policyEvaluationRequired)],
    ])}
  </section>`;
}

function renderPlanPolicyRequirement(
  requirement: AgentKernelPlanPolicyRequirementModel,
): string {
  return `<section class="mini-card" aria-label="${escapeHtml(requirement.id)}">
    <div class="badge-row">
      ${badge(formatLabel(requirement.requiredOutcome), toneForPolicy(requirement.requiredOutcome))}
      ${badge("policy evaluation required", "review")}
    </div>
    ${kv([
      ["Requirement id", requirement.id],
      ["Step id", requirement.stepId],
      ["Purpose", requirement.purpose],
      ["Scope", requirement.scope],
      ["Risk", formatLabel(requirement.risk)],
      ["Sensitivity", formatLabel(requirement.sensitivity)],
      ["Data boundary", formatLabel(requirement.dataBoundary)],
      ["Retention", formatLabel(requirement.retention)],
      ["Required outcome", formatLabel(requirement.requiredOutcome)],
    ])}
  </section>`;
}

function renderCapabilityLookups(model: AgentKernelInspectorModel): string {
  const rows = model.capabilityLookups
    .map((lookup) => renderCapabilityLookupRow(lookup))
    .join("");

  return panel(
    "Capability lookup",
    `${badge("provider neutral", "safe")}${badge("dry-run only", "dry-run")}`,
    `<p class="summary">Capability manifests are metadata for policy and task graph composition. They do not create sensing, adapter, model, or execution authority.</p>
    <table class="table">
      <thead>
        <tr>
          <th>Capability</th>
          <th>Status</th>
          <th>Policy</th>
          <th>Boundary</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`,
  );
}

function renderCapabilityLookupRow(
  lookup: AgentKernelCapabilityLookupModel,
): string {
  return `<tr>
    <td>${escapeHtml(lookup.capabilityId)}<br><span class="summary">${escapeHtml(lookup.actionKind)}</span></td>
    <td>${badge(formatLabel(lookup.status), lookup.status === "found" ? "safe" : "blocked")}<br>${escapeHtml(lookup.reason)}</td>
    <td>${escapeHtml(`policyRequired: ${String(lookup.policy.policyRequired)}, bypassAllowed: ${String(lookup.policy.bypassAllowed)}, requiresConfirmation: ${String(lookup.policy.requiresConfirmation)}`)}</td>
    <td>${escapeHtml(`${formatLabel(lookup.sensitivity)} / ${formatLabel(lookup.dataBoundary)} / ${formatLabel(lookup.retention)}`)}<br><span class="summary">${escapeHtml(joinOrNone(lookup.constraints))}</span></td>
  </tr>`;
}

function renderTaskGraph(model: AgentKernelInspectorModel): string {
  const graph = model.taskGraph;
  const nodes = graph.nodes.map(renderTaskGraphNode).join("");

  return panel(
    "Task graph nodes",
    `${badge(formatLabel(graph.executionMode), "dry-run")}${badge("executed: false", "safe")}`,
    `${kv([
      ["Graph id", graph.id],
      ["Created at", graph.createdAt],
      ["Planner decision", graph.plannerDecisionId],
      ["Execution mode", formatLabel(graph.executionMode)],
      ["Policy evaluation required", String(graph.policyEvaluationRequired)],
      ["Executed", String(graph.executed)],
      ["Performed effects", String(graph.performedEffects)],
      ["Edge count", String(graph.edges.length)],
    ])}
    <div class="card-list">${nodes}</div>`,
  );
}

function renderTaskGraphNode(node: AgentKernelTaskGraphNodeModel): string {
  return `<section class="mini-card" aria-label="${escapeHtml(node.label)}">
    <div class="badge-row">
      ${badge(formatLabel(node.resultStatus), toneForTaskStatus(node.resultStatus))}
      ${badge(`policy: ${formatLabel(node.policyOutcome)}`, toneForPolicy(node.policyOutcome))}
      ${badge("executed: false", "safe")}
    </div>
    <h3>${escapeHtml(node.label)}</h3>
    ${kv([
      ["Node id", node.id],
      ["Action", `${node.actionKind} (${node.actionId})`],
      ["Action type", node.actionType],
      ["Capability", node.capabilityId],
      ["Purpose", node.purpose],
      ["Scope", node.scope],
      ["Risk", formatLabel(node.risk)],
      ["Sensitivity", formatLabel(node.sensitivity)],
      ["Data boundary", formatLabel(node.dataBoundary)],
      ["Retention", formatLabel(node.retention)],
      ["Permission grants", joinOrNone(node.permissionGrantIds)],
      ["Policy requirement", node.policyRequirementId],
      ["Policy decision", node.policyDecisionId],
      ["Result reason", node.resultReason],
      ["Recorded at", node.recordedAt],
      ["Executed", String(node.executed)],
      ["Performed effects", String(node.performedEffects)],
      ["Constraints", joinOrNone(node.constraints)],
    ])}
  </section>`;
}

function renderPolicyDryRun(model: AgentKernelInspectorModel): string {
  const result = model.policyDryRun;

  return panel(
    "Policy/dry-run result",
    `${badge(formatLabel(result.policyOutcomeUiState), toneForPolicy(result.policyOutcome))}${badge("dry-run only", "dry-run")}`,
    `${kv([
      ["Result id", result.id],
      ["Action id", result.actionId],
      ["Task node", result.taskNodeId],
      ["Policy decision", result.policyDecisionId],
      ["Evaluated at", result.evaluatedAt],
      ["Policy outcome", formatLabel(result.policyOutcome)],
      ["Matched rule", result.matchedRule],
      ["Reason", result.policyReason],
      ["Requires confirmation", String(result.requiresConfirmation)],
      ["Dry-run status", formatLabel(result.dryRunStatus)],
      ["Dry-run summary", result.dryRunSummary],
      ["Policy evaluation required", String(result.policyEvaluationRequired)],
      ["Approval does not execute", String(result.approvalDoesNotExecute)],
      ["Would execute", String(result.wouldExecute)],
      ["Action executed", String(result.actionExecuted)],
      ["Adapter called", String(result.adapterCalled)],
      ["Executor called", String(result.executorCalled)],
      ["Confirmation receipt created", String(result.confirmationReceiptCreated)],
      ["Performed effects", String(result.performedEffects.length)],
      ["Constraints", joinOrNone(result.constraints)],
    ])}`,
  );
}

function renderRuntimeAuditTrace(model: AgentKernelInspectorModel): string {
  const trace = model.runtimeAuditTrace;
  const timeline = trace.timeline.map(renderTraceTimelineItem).join("");

  return panel(
    "Runtime audit trace summary",
    `${badge("in memory only", "safe")}${badge("redacted", "safe")}${badge("dry-run summary", "dry-run")}`,
    `${kv([
      ["Trace id", trace.traceId],
      ["Created at", trace.createdAt],
      ["Purpose", trace.purpose],
      ["Event count", String(trace.eventCount)],
      ["Latest at", trace.latestAt],
      ["Policy outcomes", joinOrNone(trace.policyOutcomes.map(formatLabel))],
      ["Permission grants", joinOrNone(trace.permissionGrantIds)],
      ["Revoked grants", joinOrNone(trace.revokedPermissionGrantIds)],
      ["Dry-run statuses", joinOrNone(trace.dryRunStatuses.map(formatLabel))],
      ["Action dry-run count", String(trace.actionDryRunCount)],
      ["Storage", formatLabel(trace.storage)],
      ["Sensitive details redacted", String(trace.sensitiveDetailsRedacted)],
      ["Raw sensitive content included", String(trace.rawSensitiveContentIncluded)],
      ["Actions executed", String(trace.actionsExecuted)],
      ["External transmission", String(trace.externalTransmission)],
      ["Performed effects", String(trace.performedEffects.length)],
    ])}
    <ol class="timeline">${timeline}</ol>`,
  );
}

function renderTraceTimelineItem(
  item: AgentKernelRuntimeAuditTraceTimelineItemModel,
): string {
  return `<li>
    <time datetime="${escapeHtml(item.occurredAt)}">${escapeHtml(item.occurredAt)}</time>
    <div>
      <div class="badge-row">
        ${badge(formatLabel(item.stage), "neutral")}
        ${badge(formatLabel(item.outcome), toneForAudit(item.outcome))}
        ${badge(`risk: ${formatLabel(item.risk)}`, toneForRisk(item.risk))}
      </div>
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.summary)}</p>
      <p>Related: ${escapeHtml(item.relatedIds.join(", "))}. Sensitive details redacted: ${escapeHtml(String(item.sensitiveDetailsRedacted))}.</p>
    </div>
  </li>`;
}

function renderReviewControls(model: AgentKernelInspectorModel): string {
  return panel(
    "Inspector review controls",
    `${badge("intent only", "review")}${badge("disabled", "safe")}`,
    `<p class="summary">These disabled controls document UI review intents only. They cannot approve execution, issue receipts, call adapters, or change runtime state.</p>
    <div class="controls" aria-label="Disabled agent kernel inspector controls">
      ${renderReviewControl(model.reviewControls.approve, "primary")}
      ${renderReviewControl(model.reviewControls.deny, "neutral")}
      ${renderReviewControl(model.reviewControls.reviewAudit, "neutral")}
      ${renderReviewControl(model.reviewControls.pause, "neutral")}
    </div>`,
  );
}

function renderReviewControl(
  control: AgentKernelInspectorReviewControlModel,
  tone: "primary" | "neutral",
): string {
  const className = tone === "primary" ? "control primary" : "control";

  return `<button class="${className}" type="button" disabled>${escapeHtml(control.label)} intent only (disabled; approval does not execute; would execute: ${String(control.wouldExecuteAction)})</button>`;
}

function panel(title: string, meta: string, body: string): string {
  return `<section class="panel" aria-label="${escapeHtml(title)}">
    <div class="panel-header">
      <h2>${escapeHtml(title)}</h2>
      <div class="badge-row">${meta}</div>
    </div>
    <div class="panel-body">${body}</div>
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

function badge(label: string, tone: InspectorBadgeTone): string {
  const toneClass = tone === "neutral" ? "" : ` ${tone}`;

  return `<span class="badge${toneClass}">${escapeHtml(label)}</span>`;
}

function toneForPolicy(outcome: PolicyOutcome): InspectorBadgeTone {
  if (outcome === "blocked") {
    return "blocked";
  }

  if (outcome === "requires_confirmation") {
    return "review";
  }

  return "safe";
}

function toneForAudit(outcome: AuditOutcome): InspectorBadgeTone {
  if (outcome === "denied") {
    return "blocked";
  }

  if (outcome === "asked" || outcome === "dry_run") {
    return "dry-run";
  }

  return "safe";
}

function toneForRisk(risk: UiRiskLevel): InspectorBadgeTone {
  if (risk === "critical" || risk === "high") {
    return "blocked";
  }

  if (risk === "medium" || risk === "unknown") {
    return "review";
  }

  return "safe";
}

function toneForTaskStatus(status: string): InspectorBadgeTone {
  if (status === "blocked") {
    return "blocked";
  }

  if (status === "review_required") {
    return "review";
  }

  return "dry-run";
}

function toneForModelPreviewStatus(
  status: ModelInvocationPreviewStatus,
): InspectorBadgeTone {
  if (status === "blocked" || status === "unavailable" || status === "disabled") {
    return "blocked";
  }

  if (status === "awaiting_policy") {
    return "review";
  }

  return "dry-run";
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
