import type {
  AuditLogItem,
  ConfirmationReceiptPreviewModel,
  ConfirmationReviewControlModel,
  ConfirmationReviewModel,
  ConsentStatus,
  ContextOmissionModel,
  PermissionGrantUsageModel,
  PermissionPromptModel,
  UiIntentLogItem,
  UiRiskLevel,
  UiStateModel,
} from "./view-models.js";

type BadgeTone = "neutral" | "safe" | "review" | "blocked" | "dry-run";

const htmlEscapePattern = /[&<>"']/g;
const htmlEscapes: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function renderSyntheticDevUiHtml(state: UiStateModel): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Vigilith Local Synthetic Dev UI</title>
  <style>
    :root {
      color-scheme: light;
      --background: #f6f7f3;
      --surface: #ffffff;
      --surface-muted: #eef3ef;
      --text: #18211f;
      --muted: #5f6e68;
      --line: #d9dfda;
      --teal: #0f766e;
      --teal-soft: #d9f2ec;
      --amber: #b45309;
      --amber-soft: #fff2cf;
      --rose: #be123c;
      --rose-soft: #ffe4e6;
      --blue: #1d4ed8;
      --blue-soft: #dbeafe;
      --ink: #27312e;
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

    button,
    input,
    select,
    textarea {
      font: inherit;
    }

    .page {
      width: min(1180px, calc(100% - 32px));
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
    p {
      margin: 0;
    }

    h1 {
      font-size: clamp(1.55rem, 4vw, 2.25rem);
      line-height: 1.08;
      font-weight: 760;
    }

    h2 {
      font-size: 1rem;
      line-height: 1.2;
      font-weight: 720;
    }

    h3 {
      font-size: 0.9rem;
      line-height: 1.25;
      font-weight: 700;
    }

    .subtitle {
      margin-top: 8px;
      max-width: 760px;
      color: var(--muted);
      line-height: 1.55;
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
      color: var(--ink);
      font-size: 0.78rem;
      font-weight: 680;
      white-space: nowrap;
    }

    .badge.safe {
      border-color: #99d9c8;
      background: var(--teal-soft);
      color: var(--teal);
    }

    .badge.review,
    .badge.dry-run {
      border-color: #f1c77c;
      background: var(--amber-soft);
      color: var(--amber);
    }

    .badge.blocked {
      border-color: #f5b5c0;
      background: var(--rose-soft);
      color: var(--rose);
    }

    .boundary-strip {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 1px;
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--line);
      margin-bottom: 18px;
    }

    .boundary-flag {
      min-height: 72px;
      padding: 12px;
      background: var(--surface);
    }

    .boundary-flag strong {
      display: block;
      margin-bottom: 4px;
      font-size: 0.88rem;
    }

    .boundary-flag span {
      display: block;
      color: var(--muted);
      font-size: 0.78rem;
      line-height: 1.35;
    }

    .dashboard {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(320px, 0.86fr);
      gap: 16px;
      align-items: start;
    }

    .column {
      display: grid;
      gap: 16px;
      min-width: 0;
    }

    .panel {
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--surface);
      overflow: hidden;
    }

    .panel-header {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px;
      border-bottom: 1px solid var(--line);
      background: #fbfcfa;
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
      grid-template-columns: minmax(120px, 0.42fr) minmax(0, 1fr);
      gap: 0;
      border: 1px solid var(--line);
      border-radius: 8px;
      overflow: hidden;
    }

    .kv dt,
    .kv dd {
      margin: 0;
      padding: 10px 12px;
      border-bottom: 1px solid var(--line);
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .kv dt {
      background: var(--surface-muted);
      color: var(--muted);
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
    }

    .kv dd {
      color: var(--text);
      line-height: 1.45;
    }

    .kv dt:last-of-type,
    .kv dd:last-of-type {
      border-bottom: 0;
    }

    .list {
      display: grid;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .list li {
      padding: 10px 12px;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: #fbfcfa;
      line-height: 1.45;
    }

    .split {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .table {
      width: 100%;
      border-collapse: collapse;
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: 8px;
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
      font-size: 0.76rem;
      text-transform: uppercase;
    }

    .table tr:last-child td {
      border-bottom: 0;
    }

    .prompt {
      display: grid;
      gap: 12px;
      padding: 12px;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: #fbfcfa;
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
      font-weight: 700;
      cursor: not-allowed;
    }

    .control.primary {
      border-color: #99d9c8;
      background: var(--teal-soft);
      color: var(--teal);
    }

    .timeline {
      display: grid;
      gap: 0;
      margin: 0;
      padding: 0;
      list-style: none;
      border: 1px solid var(--line);
      border-radius: 8px;
      overflow: hidden;
    }

    .timeline li {
      display: grid;
      grid-template-columns: 112px minmax(0, 1fr);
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

    .footer-note {
      margin-top: 18px;
      color: var(--muted);
      font-size: 0.86rem;
      line-height: 1.5;
    }

    @media (max-width: 880px) {
      .topbar,
      .dashboard,
      .split,
      .boundary-strip {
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
    <header class="topbar">
      <div>
        <h1>Vigilith Local Synthetic Dev UI</h1>
        <p class="subtitle">${escapeHtml(state.ambientStatus.summary)} This page renders the existing UiStateModel locally, with no connected sensing runtime, no real adapter I/O, no model invocation, and no real action execution path. Boundary summary: no sensing/no adapter/no model/no execution.</p>
      </div>
      <div class="badge-row" aria-label="Ambient status">
        ${badge(formatLabel(state.ambientStatus.mode), toneForMode(state.ambientStatus.mode))}
        ${badge("synthetic fixtures only", "safe")}
        ${badge("approval does not execute", "review")}
      </div>
    </header>

    <section class="boundary-strip" aria-label="Safety boundary">
      <div class="boundary-flag">
        <strong>synthetic fixtures only</strong>
        <span>${escapeHtml(formatLabel(state.safetyBoundary.dataSource))}</span>
      </div>
      <div class="boundary-flag">
        <strong>no real sensing</strong>
        <span>Real sensing available: ${escapeHtml(String(state.safetyBoundary.realSensingAvailable))}</span>
      </div>
      <div class="boundary-flag">
        <strong>no real adapter I/O</strong>
        <span>No service, provider, desktop, or action adapter is connected.</span>
      </div>
      <div class="boundary-flag">
        <strong>no real action execution</strong>
        <span>Real action execution available: ${escapeHtml(String(state.safetyBoundary.realActionExecutionAvailable))}</span>
      </div>
      <div class="boundary-flag">
        <strong>approval does not execute</strong>
        <span>Review controls are disabled and record no effects.</span>
      </div>
    </section>

    <div class="dashboard">
      <div class="column">
        ${renderSafetyBoundary(state)}
        ${renderConsentPanel(state)}
        ${renderContextSnapshot(state)}
      </div>
      <div class="column">
        ${renderInterventionSuggestion(state)}
        ${renderPolicyDecision(state)}
        ${renderConfirmationReviews(state)}
        ${renderDryRunAction(state)}
        ${renderAuditTimeline(state)}${renderOptionalIntentLog(state)}
      </div>
    </div>

    <p class="footer-note">Development fixture rendered from <code>@vigilith/ui</code>. Opening this file does not request permissions, start collection, transmit data, persist sensitive content, or execute actions.</p>
  </main>
</body>
</html>
`;
}

function renderSafetyBoundary(state: UiStateModel): string {
  return panel(
    "Safety boundary",
    [badge(state.safetyBoundary.label, "safe")].join(""),
    `<p class="summary">${escapeHtml(state.safetyBoundary.explanation)}</p>
    ${kv([
      ["Data source", formatLabel(state.safetyBoundary.dataSource)],
      ["No real sensing", String(!state.safetyBoundary.realSensingAvailable)],
      ["No real adapter I/O", "true"],
      [
        "No real action execution",
        String(!state.safetyBoundary.realActionExecutionAvailable),
      ],
      ["Persists sensitive data", String(state.safetyBoundary.persistsSensitiveData)],
      [
        "Transmits sensitive data",
        String(state.safetyBoundary.transmitsSensitiveData),
      ],
    ])}`,
  );
}

function renderConsentPanel(state: UiStateModel): string {
  const grantRows = state.permissionPanel.grants
    .map((grant) => renderGrantRow(grant))
    .join("");
  const consentRows = state.consentStatuses
    .map((consent) => renderConsentRow(consent))
    .join("");
  const prompts = state.permissionPrompts
    .map((prompt) => renderPermissionPrompt(prompt))
    .join("");

  return panel(
    "Consent/permission panel",
    badge("always visible", "safe"),
    `<p class="summary">${escapeHtml(state.permissionPanel.summary)}</p>
    <h3>Grant usage</h3>
    <table class="table">
      <thead>
        <tr>
          <th>Capability</th>
          <th>Scope</th>
          <th>State</th>
          <th>Used for</th>
        </tr>
      </thead>
      <tbody>${grantRows}</tbody>
    </table>
    <h3>Consent states</h3>
    <table class="table">
      <thead>
        <tr>
          <th>Capability</th>
          <th>State</th>
          <th>Scope</th>
          <th>Destinations</th>
        </tr>
      </thead>
      <tbody>${consentRows}</tbody>
    </table>
    <h3>Pending review</h3>
    ${prompts}`,
  );
}

function renderContextSnapshot(state: UiStateModel): string {
  const snapshot = state.contextSnapshot;

  return panel(
    "Context snapshot",
    badge(snapshot.synthetic ? "synthetic" : "non-synthetic", "safe"),
    `<p class="summary">${escapeHtml(snapshot.summary)}</p>
    ${kv([
      ["Snapshot id", snapshot.id],
      ["Assembled at", snapshot.assembledAt],
      ["Max sensitivity", formatLabel(snapshot.maxSensitivity)],
      ["Raw sensitive content included", String(snapshot.rawSensitiveContentIncluded)],
      ["Retention", snapshot.retentionSummary],
      ["Used grants", snapshot.usedGrantIds.join(", ")],
    ])}
    <div class="split">
      <section>
        <h3>Included context</h3>
        ${list(snapshot.includedContext)}
      </section>
      <section>
        <h3>Omitted context</h3>
        ${list(snapshot.omittedContext.map(renderOmission))}
      </section>
    </div>`,
  );
}

function renderInterventionSuggestion(state: UiStateModel): string {
  const suggestion = state.interventionSuggestion;

  return panel(
    "Intervention suggestion",
    badge(formatLabel(suggestion.state), toneForRisk(suggestion.risk)),
    `<h3>${escapeHtml(suggestion.title)}</h3>
    ${kv([
      ["Why now", suggestion.whyNow],
      ["Why intervene", suggestion.whyIntervene],
      ["Proposed action", suggestion.proposedActionSummary],
      ["Risk", formatLabel(suggestion.risk)],
      ["Context snapshot", suggestion.contextSnapshotId],
      ["Used grants", suggestion.usedGrantIds.join(", ")],
    ])}`,
  );
}

function renderPolicyDecision(state: UiStateModel): string {
  const decision = state.policyDecision;

  return panel(
    "Policy decision",
    badge(formatLabel(decision.outcome), toneForPolicy(decision.outcome)),
    `${kv([
      ["Decision id", decision.id],
      ["Evaluated at", decision.evaluatedAt],
      ["Matched rule", decision.matchedRule],
      ["Requires confirmation", String(decision.requiresConfirmation)],
      ["Reason", decision.reason],
      ["Used grants", decision.usedGrantIds.join(", ")],
    ])}
    <h3>Blockers</h3>
    ${list(decision.blockers.length > 0 ? decision.blockers : ["None"])}`,
  );
}

function renderConfirmationReviews(state: UiStateModel): string {
  const reviews = state.confirmationReviews
    .map((review) => renderConfirmationReview(review))
    .join("");

  return panel(
    "Confirmation review",
    badge(`${state.confirmationReviews.length} UI states`, "review"),
    `<p class="summary">Confirmation reviews are presentation contracts. Deny, approve, revoke, and pause controls emit intents only; approval does not execute an action.</p>
    ${reviews}`,
  );
}

function renderConfirmationReview(review: ConfirmationReviewModel): string {
  return `<section class="prompt" aria-label="${escapeHtml(review.title)}">
    <div class="badge-row">
      ${badge(formatLabel(review.policyOutcomeUiState), toneForPolicy(review.policyOutcome))}
      ${badge(`risk: ${formatLabel(review.action.risk)}`, toneForRisk(review.action.risk))}
      ${badge("approval does not execute", "review")}
    </div>
    <h3>${escapeHtml(review.title)}</h3>
    <p class="summary">${escapeHtml(review.summary)}</p>
    ${kv([
      ["Review id", review.id],
      ["Policy decision", review.policyDecisionId],
      ["Policy outcome", formatLabel(review.policyOutcome)],
      ["Confirmation required", String(review.confirmationRequired)],
      ["Requested at", review.requestedAt],
      ["Expires at", review.expiresAt ?? "not applicable"],
      ["Action", `${review.action.actionKind} (${review.action.actionId})`],
      ["Action summary", review.action.summary],
      ["Scope", review.action.scope],
      ["Purpose", review.action.purpose],
      ["Sensitivity", formatLabel(review.action.sensitivity)],
      ["Data boundary", formatLabel(review.action.dataBoundary)],
      ["Impacts", joinOrNone(review.action.impacts.map(formatLabel))],
      ["Destinations", joinOrNone(review.action.dataDestinations)],
      ["Retention", review.action.retentionSummary],
      ["Used grants", joinOrNone(review.action.usedGrantIds)],
      ["Denial path visible", String(review.denialPathVisible)],
      ["Revoke visible", String(review.revokeControlVisible)],
      ["Pause visible", String(review.pauseControlVisible)],
      ["Approval does not execute", String(review.approvalDoesNotExecute)],
    ])}
    ${renderReceiptPreview(review.receiptPreview)}
    ${renderConfirmationControls(review)}
  </section>`;
}

function renderReceiptPreview(
  receiptPreview: ConfirmationReceiptPreviewModel | undefined,
): string {
  if (receiptPreview === undefined) {
    return `<h3>Receipt preview</h3><p class="summary">No confirmation receipt preview is available for this policy outcome.</p>`;
  }

  return `<h3>Receipt preview</h3>
    ${kv([
      ["Preview id", receiptPreview.id],
      ["Confirmation request", receiptPreview.confirmationRequestId],
      ["Policy decision", receiptPreview.policyDecisionId],
      ["Confirmation requested at", receiptPreview.confirmationRequestedAt],
      ["Previewed at", receiptPreview.previewedAt],
      ["Would record confirmed at", receiptPreview.wouldRecordConfirmedAt],
      ["Expires at", receiptPreview.expiresAt],
      ["Revocable", String(receiptPreview.revocable)],
      ["Preview only", String(receiptPreview.previewOnly)],
      ["Approval does not execute", String(receiptPreview.approvalDoesNotExecute)],
      ["Would execute", String(receiptPreview.wouldExecute)],
      ["Performed effects", String(receiptPreview.performedEffects.length)],
      [
        "Separate policy evaluation required",
        String(receiptPreview.executionRequiresSeparatePolicyEvaluation),
      ],
    ])}`;
}

function renderConfirmationControls(review: ConfirmationReviewModel): string {
  return `<div class="controls" aria-label="Disabled confirmation intent controls">
    ${renderConfirmationControl(review.controls.approve, "primary")}
    ${renderConfirmationControl(review.controls.deny, "neutral")}
    ${renderConfirmationControl(review.controls.revoke, "neutral")}
    ${renderConfirmationControl(review.controls.pause, "neutral")}
  </div>`;
}

function renderConfirmationControl(
  control: ConfirmationReviewControlModel,
  tone: "primary" | "neutral",
): string {
  const className = tone === "primary" ? "control primary" : "control";

  return `<button class="${className}" type="button" disabled>${escapeHtml(control.label)} intent only (disabled; model enabled: ${String(control.enabled)})</button>`;
}

function renderDryRunAction(state: UiStateModel): string {
  const action = state.dryRunAction;

  return panel(
    "Dry-run action",
    badge(formatLabel(action.status), "dry-run"),
    `${kv([
      ["Action id", action.id],
      ["Summary", action.summary],
      ["Would execute", String(action.wouldExecute)],
      ["Performed effects", String(action.performedEffects.length)],
      ["Execution prevented", action.executionPreventedReason],
      ["Policy decision", action.policyDecisionId],
    ])}`,
  );
}

function renderAuditTimeline(state: UiStateModel): string {
  const items = state.auditTimeline.items.map(renderAuditItem).join("");

  return panel(
    "Audit timeline",
    badge("always visible", "safe"),
    `<p class="summary">${escapeHtml(state.auditTimeline.explanationSummary)}</p>
    <ol class="timeline">${items}</ol>`,
  );
}

function renderIntentLog(state: UiStateModel): string {
  if (state.intentLog === undefined) {
    return "";
  }

  const items = state.intentLog.items.map(renderIntentLogItem).join("");

  return panel(
    "UI intent log",
    `${badge("intent only", "review")}${badge("no adapter calls", "safe")}`,
    `<p class="summary">${escapeHtml(state.intentLog.explanationSummary)}</p>
    ${kv([
      ["Latest at", state.intentLog.latestAt ?? "none"],
      ["Always visible", String(state.intentLog.alwaysVisible)],
      ["Sensitive details redacted", String(state.intentLog.sensitiveDetailsRedacted)],
      ["Creates confirmation receipts", String(state.intentLog.createsConfirmationReceipts)],
      ["Actions executed", String(state.intentLog.actionsExecuted)],
      ["Adapters called", String(state.intentLog.adaptersCalled)],
      ["Revoke intents visible", String(state.intentLog.revokeIntentsVisible)],
      ["Pause intents visible", String(state.intentLog.pauseIntentsVisible)],
    ])}
    <ol class="timeline">${items}</ol>`,
  );
}

function renderOptionalIntentLog(state: UiStateModel): string {
  const intentLog = renderIntentLog(state);

  return intentLog.length === 0 ? "" : `\n        ${intentLog}`;
}

function renderGrantRow(grant: PermissionGrantUsageModel): string {
  return `<tr>
    <td>${escapeHtml(grant.capabilityLabel)}<br><span class="summary">${escapeHtml(grant.grantId)}</span></td>
    <td>${escapeHtml(grant.scopeSummary)}</td>
    <td>${badge(formatLabel(grant.state), grant.state === "granted" ? "safe" : "blocked")}</td>
    <td>${escapeHtml(grant.usedFor)} Revocable: ${escapeHtml(String(grant.revocable))}</td>
  </tr>`;
}

function renderConsentRow(consent: ConsentStatus): string {
  return `<tr>
    <td>${escapeHtml(consent.label)}<br><span class="summary">${escapeHtml(consent.capabilityId)}</span></td>
    <td>${badge(formatLabel(consent.state), consent.state === "granted" ? "safe" : "neutral")}</td>
    <td>${escapeHtml(consent.scope)}<br><span class="summary">${escapeHtml(consent.retentionSummary)}</span></td>
    <td>${escapeHtml(consent.dataDestinations.join(", ") || "none")}</td>
  </tr>`;
}

function renderPermissionPrompt(prompt: PermissionPromptModel): string {
  return `<section class="prompt" aria-label="${escapeHtml(prompt.title)}">
    <div class="badge-row">
      ${badge(formatLabel(prompt.state), "review")}
      ${badge(`risk: ${formatLabel(prompt.risk)}`, toneForRisk(prompt.risk))}
      ${badge("approval does not execute", "review")}
    </div>
    <h3>${escapeHtml(prompt.title)}</h3>
    <p class="summary">${escapeHtml(prompt.explanation)}</p>
    ${kv([
      ["Capability", prompt.capability],
      ["Requested scope", prompt.requestedScope],
      ["Destinations", prompt.dataDestinations.join(", ")],
      ["Retention", prompt.retentionSummary],
      ["Can deny", String(prompt.canDeny)],
      ["Can revoke after grant", String(prompt.canRevokeAfterGrant)],
      ["Approval does not execute", String(prompt.approvalDoesNotExecute)],
    ])}
    <h3>Consequences</h3>
    ${list(prompt.consequences)}
    <div class="controls" aria-label="Disabled synthetic controls">
      <button class="control primary" type="button" disabled>${escapeHtml(prompt.approveOnceLabel)} (disabled)</button>
      <button class="control" type="button" disabled>${escapeHtml(prompt.denyLabel)} (disabled)</button>
    </div>
  </section>`;
}

function renderAuditItem(item: AuditLogItem): string {
  return `<li>
    <time datetime="${escapeHtml(item.occurredAt)}">${escapeHtml(item.occurredAt)}</time>
    <div>
      <div class="badge-row">
        ${badge(formatLabel(item.category), "neutral")}
        ${badge(formatLabel(item.outcome), toneForAudit(item.outcome))}
        ${badge(`risk: ${formatLabel(item.risk)}`, toneForRisk(item.risk))}
      </div>
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.summary)} ${escapeHtml(item.explanation)}</p>
      <p>Related: ${escapeHtml(item.relatedIds.join(", "))}. Sensitive details redacted: ${escapeHtml(String(item.sensitiveDetailsRedacted))}.</p>
    </div>
  </li>`;
}

function renderIntentLogItem(item: UiIntentLogItem): string {
  return `<li>
    <time datetime="${escapeHtml(item.occurredAt)}">${escapeHtml(item.occurredAt)}</time>
    <div>
      <div class="badge-row">
        ${badge(formatLabel(item.intentType), "review")}
        ${badge("redacted", "safe")}
        ${badge("would execute: false", "safe")}
      </div>
      <h3>${escapeHtml(formatLabel(item.intentType))} intent</h3>
      <p>${escapeHtml(item.summary)}</p>
      <p>Source: ${escapeHtml(item.sourceIntentType)}. Related: ${escapeHtml(item.relatedIds.join(", "))}. Sensitive details redacted: ${escapeHtml(String(item.sensitiveDetailsRedacted))}.</p>
      <p>Creates confirmation receipt: ${escapeHtml(String(item.createsConfirmationReceipt))}. Action executed: ${escapeHtml(String(item.actionExecuted))}. Adapter called: ${escapeHtml(String(item.adapterCalled))}. Performed effects: ${escapeHtml(String(item.performedEffects.length))}.</p>
    </div>
  </li>`;
}

function renderOmission(omission: ContextOmissionModel): string {
  return `${omission.category}: ${omission.reason}`;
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

function list(items: readonly string[]): string {
  return `<ul class="list">${items
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("")}</ul>`;
}

function joinOrNone(items: readonly string[]): string {
  return items.length > 0 ? items.join(", ") : "none";
}

function badge(label: string, tone: BadgeTone): string {
  const toneClass = tone === "neutral" ? "" : ` ${tone}`;

  return `<span class="badge${toneClass}">${escapeHtml(label)}</span>`;
}

function toneForMode(mode: string): BadgeTone {
  if (mode === "blocked") {
    return "blocked";
  }

  if (mode === "review_required") {
    return "review";
  }

  return "safe";
}

function toneForPolicy(outcome: string): BadgeTone {
  if (outcome === "blocked") {
    return "blocked";
  }

  if (outcome === "requires_confirmation") {
    return "review";
  }

  return "safe";
}

function toneForAudit(outcome: string): BadgeTone {
  if (outcome === "denied") {
    return "blocked";
  }

  if (outcome === "asked" || outcome === "dry_run") {
    return "dry-run";
  }

  return "safe";
}

function toneForRisk(risk: UiRiskLevel): BadgeTone {
  if (risk === "critical" || risk === "high") {
    return "blocked";
  }

  if (risk === "medium" || risk === "unknown") {
    return "review";
  }

  return "safe";
}

function formatLabel(value: string): string {
  return value.replaceAll("_", " ");
}

function escapeHtml(value: string): string {
  return value.replace(htmlEscapePattern, (match) => htmlEscapes[match] ?? match);
}
