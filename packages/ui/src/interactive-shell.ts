import type {
  AuditLogItem,
  ConfirmationReviewControlModel,
  ConfirmationReviewModel,
  ConsentStatus,
  PermissionGrantUsageModel,
  PermissionPromptModel,
  UiRiskLevel,
  UiStateModel,
} from "./view-models.js";

type Tone = "neutral" | "safe" | "review" | "blocked" | "dry-run";

const htmlEscapePattern = /[&<>"']/g;
const htmlEscapes: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function renderInteractiveDevUiShellHtml(state: UiStateModel): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Vigilith Local Interactive Dev UI Shell</title>
  <style>
    :root {
      color-scheme: light;
      --background: #f5f7fb;
      --surface: #ffffff;
      --surface-muted: #f0f3f8;
      --text: #17201c;
      --muted: #596861;
      --line: #d8dee8;
      --safe: #087f5b;
      --safe-soft: #dff7ec;
      --review: #a16207;
      --review-soft: #fff3cf;
      --blocked: #be123c;
      --blocked-soft: #ffe4e6;
      --dry-run: #1d4ed8;
      --dry-run-soft: #dbeafe;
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

    button {
      font: inherit;
    }

    h1,
    h2,
    h3,
    p {
      margin: 0;
    }

    h1 {
      font-size: clamp(1.55rem, 4vw, 2.2rem);
      line-height: 1.08;
      font-weight: 780;
    }

    h2 {
      font-size: 1rem;
      line-height: 1.25;
      font-weight: 740;
    }

    h3 {
      font-size: 0.9rem;
      line-height: 1.25;
      font-weight: 720;
    }

    .shell {
      width: min(1240px, calc(100% - 32px));
      margin: 0 auto;
      padding: 22px 0 42px;
    }

    .appbar {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 16px;
      align-items: start;
      padding-bottom: 16px;
      border-bottom: 1px solid var(--line);
    }

    .eyebrow {
      margin-bottom: 6px;
      color: var(--muted);
      font-size: 0.78rem;
      font-weight: 760;
      text-transform: uppercase;
    }

    .subtitle {
      margin-top: 8px;
      max-width: 820px;
      color: var(--muted);
      line-height: 1.55;
    }

    .toolbar,
    .tabs,
    .controls,
    .badge-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }

    .toolbar {
      justify-content: flex-end;
      max-width: 430px;
    }

    .button {
      min-height: 36px;
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 8px 11px;
      background: var(--surface);
      color: var(--text);
      font-size: 0.86rem;
      font-weight: 720;
      cursor: pointer;
    }

    .button:hover,
    .button:focus-visible {
      border-color: #9aa7ba;
      background: var(--surface-muted);
      outline: none;
    }

    .button.primary {
      border-color: #85ccb4;
      background: var(--safe-soft);
      color: var(--safe);
    }

    .button.review {
      border-color: #f0c56f;
      background: var(--review-soft);
      color: var(--review);
    }

    .button.danger {
      border-color: #f5a8b7;
      background: var(--blocked-soft);
      color: var(--blocked);
    }

    .button:disabled {
      cursor: not-allowed;
      opacity: 0.55;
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
      font-weight: 720;
      white-space: nowrap;
    }

    .badge.safe {
      border-color: #9bd7c1;
      background: var(--safe-soft);
      color: var(--safe);
    }

    .badge.review {
      border-color: #efc56f;
      background: var(--review-soft);
      color: var(--review);
    }

    .badge.blocked {
      border-color: #f4a9b8;
      background: var(--blocked-soft);
      color: var(--blocked);
    }

    .badge.dry-run {
      border-color: #adc7ff;
      background: var(--dry-run-soft);
      color: var(--dry-run);
    }

    .boundary-band,
    .status-grid,
    .content-grid {
      display: grid;
      gap: 12px;
    }

    .boundary-band {
      grid-template-columns: repeat(5, minmax(0, 1fr));
      margin-top: 16px;
    }

    .boundary-flag,
    .status-card,
    .panel,
    .side-panel {
      border: 1px solid var(--line);
      border-radius: 8px;
      background: var(--surface);
    }

    .boundary-flag,
    .status-card {
      min-height: 82px;
      padding: 12px;
    }

    .boundary-flag strong,
    .status-card strong {
      display: block;
      margin-bottom: 5px;
      font-size: 0.88rem;
    }

    .boundary-flag span,
    .status-card span,
    .summary {
      color: var(--muted);
      line-height: 1.45;
    }

    .status-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      margin-top: 12px;
    }

    .tabs {
      margin-top: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--line);
    }

    .tab-button[aria-pressed="true"] {
      border-color: #96a6bd;
      background: #e8edf5;
    }

    .content-grid {
      grid-template-columns: minmax(250px, 0.34fr) minmax(0, 1fr);
      align-items: start;
      margin-top: 16px;
    }

    .side-panel {
      display: grid;
      gap: 14px;
      padding: 14px;
      position: sticky;
      top: 12px;
    }

    .workspace {
      display: grid;
      gap: 14px;
      min-width: 0;
    }

    .panel {
      overflow: hidden;
    }

    .panel-header {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
      padding: 13px 15px;
      border-bottom: 1px solid var(--line);
      background: #fbfcfe;
    }

    .panel-body {
      display: grid;
      gap: 14px;
      padding: 15px;
    }

    .kv {
      display: grid;
      grid-template-columns: minmax(130px, 0.38fr) minmax(0, 1fr);
      border: 1px solid var(--line);
      border-radius: 8px;
      overflow: hidden;
    }

    .kv dt,
    .kv dd {
      margin: 0;
      min-width: 0;
      padding: 9px 11px;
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
      line-height: 1.42;
    }

    .kv dt:last-of-type,
    .kv dd:last-of-type {
      border-bottom: 0;
    }

    .table {
      width: 100%;
      border: 1px solid var(--line);
      border-collapse: collapse;
      border-radius: 8px;
      overflow: hidden;
      font-size: 0.9rem;
    }

    .table th,
    .table td {
      padding: 10px 11px;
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

    .list,
    .intent-log,
    .timeline {
      display: grid;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .list li,
    .intent-log li,
    .timeline li,
    .review-row,
    .prompt-row {
      border: 1px solid var(--line);
      border-radius: 8px;
      background: #fbfcfe;
    }

    .list li,
    .intent-log li {
      padding: 9px 10px;
      line-height: 1.42;
    }

    .intent-log {
      max-height: 280px;
      overflow: auto;
    }

    .intent-log li {
      font-size: 0.84rem;
    }

    .intent-log code {
      overflow-wrap: anywhere;
    }

    .split {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }

    .prompt-row,
    .review-row {
      display: grid;
      gap: 12px;
      padding: 12px;
    }

    .timeline li {
      display: grid;
      grid-template-columns: 120px minmax(0, 1fr);
      gap: 12px;
      padding: 12px;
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

    .local-state {
      border-left: 3px solid var(--dry-run);
      padding-left: 10px;
    }

    .footer-note {
      margin-top: 18px;
      color: var(--muted);
      font-size: 0.86rem;
      line-height: 1.5;
    }

    @media (max-width: 980px) {
      .appbar,
      .boundary-band,
      .status-grid,
      .content-grid,
      .split {
        grid-template-columns: 1fr;
      }

      .toolbar {
        justify-content: flex-start;
        max-width: none;
      }

      .side-panel {
        position: static;
      }

      .kv,
      .timeline li {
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
  <main class="shell" data-demo-root>
    <header class="appbar">
      <div>
        <p class="eyebrow">Local interactive dev shell</p>
        <h1>Vigilith UiStateModel</h1>
        <p class="subtitle">${escapeHtml(state.ambientStatus.summary)} The shell is interactive only inside this page: buttons update local demo state or append a UiIntent record, with no real sensing, no real adapter I/O, no model invocation, no real action execution, and approval does not execute. Boundary summary: no sensing/no adapter/no model/no execution.</p>
      </div>
      <div class="toolbar" aria-label="Local shell controls">
        ${intentButton("Pause", "pause_requested", { tone: "review" })}
        ${intentButton("Resume", "resume_requested")}
        ${intentButton("Permissions", "review_permissions_requested", {
          target: "permission-lifecycle",
        })}
        ${intentButton("Audit", "review_audit_requested", {
          target: "audit-timeline",
        })}
      </div>
    </header>

    ${renderBoundaryBand(state)}
    ${renderStatusGrid(state)}
    ${renderTabs()}

    <div class="content-grid">
      <aside class="side-panel" aria-label="Local intent monitor">
        <div>
          <h2>Local shell state</h2>
          <p class="summary">No network, storage, device, adapter, or executor API is connected.</p>
        </div>
        ${kv([
          ["Rendered from", "current UiStateModel"],
          ["Ambient mode", formatLabel(state.ambientStatus.mode)],
          ["Last local intent", "none"],
          ["Intent records", "0"],
          ["Dry-run effects", String(state.dryRunAction.performedEffects.length)],
        ], {
          "Ambient mode": "data-local-mode",
          "Last local intent": "data-last-intent",
          "Intent records": "data-intent-count",
          "Dry-run effects": "data-effect-count",
        })}
        <div>
          <div class="panel-header">
            <h2>Intent log</h2>
            <button class="button" type="button" data-local-action="clear_intent_log">Clear local log</button>
          </div>
          <ol class="intent-log" data-intent-log aria-live="polite">
            <li data-empty-log>Local-only intent records will appear here.</li>
          </ol>
        </div>
      </aside>

      <div class="workspace">
        ${renderSafetyBoundary(state)}
        ${renderPermissionLifecycle(state)}
        ${renderConfirmationReviews(state)}
        ${renderPolicyDecision(state)}
        ${renderDryRunAction(state)}
        ${renderAuditTimeline(state)}
      </div>
    </div>

    <p class="footer-note">Development fixture rendered from <code>@vigilith/ui</code>. It does not request permissions, start collection, call adapters, transmit data, persist sensitive content, or execute actions.</p>
  </main>
  ${renderLocalOnlyScript()}
</body>
</html>`;
}

function renderBoundaryBand(state: UiStateModel): string {
  return `<section class="boundary-band" aria-label="Safety boundary flags">
    ${boundaryFlag("synthetic fixtures only", formatLabel(state.safetyBoundary.dataSource))}
    ${boundaryFlag("no real sensing", `Real sensing available: ${String(state.safetyBoundary.realSensingAvailable)}`)}
    ${boundaryFlag("no real adapter I/O", "No service, provider, desktop, or action adapter is connected.")}
    ${boundaryFlag("no real action execution", `Real action execution available: ${String(state.safetyBoundary.realActionExecutionAvailable)}`)}
    ${boundaryFlag("approval does not execute", "Approval buttons emit local intent records only.")}
  </section>`;
}

function renderStatusGrid(state: UiStateModel): string {
  return `<section class="status-grid" aria-label="Ambient status">
    ${statusCard("Mode", badge(formatLabel(state.ambientStatus.mode), toneForMode(state.ambientStatus.mode)), { rawValue: true })}
    ${statusCard("Pending permission prompts", String(state.ambientStatus.pendingPermissionPrompts))}
    ${statusCard("Last activity", state.ambientStatus.lastActivityAt ?? "none")}
    ${statusCard("Dry-run status", badge(formatLabel(state.dryRunAction.status), "dry-run"), { rawValue: true })}
  </section>`;
}

function renderTabs(): string {
  const tabs: readonly (readonly [string, string])[] = [
    ["Safety", "safety-boundary"],
    ["Permissions", "permission-lifecycle"],
    ["Confirmations", "confirmation-reviews"],
    ["Policy", "policy-decision"],
    ["Dry run", "dry-run-action"],
    ["Audit", "audit-timeline"],
  ];

  return `<nav class="tabs" aria-label="UiStateModel sections">${tabs
    .map(
      ([label, target], index) =>
        `<button class="button tab-button" type="button" data-local-action="show_section" data-target="${target}" aria-pressed="${String(index === 0)}">${escapeHtml(label)}</button>`,
    )
    .join("")}</nav>`;
}

function renderSafetyBoundary(state: UiStateModel): string {
  return panel(
    "safety-boundary",
    "Safety boundary",
    badge(state.safetyBoundary.label, "safe"),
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
      ["Transmits sensitive data", String(state.safetyBoundary.transmitsSensitiveData)],
    ])}`,
  );
}

function renderPermissionLifecycle(state: UiStateModel): string {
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
    "permission-lifecycle",
    "Permission lifecycle",
    badge("visible and revocable", "safe"),
    `<p class="summary">${escapeHtml(state.permissionPanel.summary)}</p>
    <h3>Grant usage</h3>
    <table class="table">
      <thead>
        <tr>
          <th>Capability</th>
          <th>Scope</th>
          <th>State</th>
          <th>Local review</th>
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
    <h3>Permission prompts</h3>
    ${prompts}`,
  );
}

function renderConfirmationReviews(state: UiStateModel): string {
  const reviews = state.confirmationReviews
    .map((review) => renderConfirmationReview(review))
    .join("");

  return panel(
    "confirmation-reviews",
    "Confirmation reviews",
    badge(`${state.confirmationReviews.length} UI states`, "review"),
    `<p class="summary">Confirmation buttons emit local intents only. Approval previews review state; it does not execute, send, store, or authorize a future action without a separate policy evaluation.</p>
    ${reviews}`,
  );
}

function renderPolicyDecision(state: UiStateModel): string {
  const decision = state.policyDecision;

  return panel(
    "policy-decision",
    "Policy decision",
    badge(formatLabel(decision.outcome), toneForPolicy(decision.outcome)),
    `${kv([
      ["Decision id", decision.id],
      ["Evaluated at", decision.evaluatedAt],
      ["Matched rule", decision.matchedRule],
      ["Requires confirmation", String(decision.requiresConfirmation)],
      ["Reason", decision.reason],
      ["Used grants", joinOrNone(decision.usedGrantIds)],
    ])}
    <h3>Blockers</h3>
    ${list(decision.blockers.length > 0 ? decision.blockers : ["None"])}`,
  );
}

function renderDryRunAction(state: UiStateModel): string {
  const action = state.dryRunAction;

  return panel(
    "dry-run-action",
    "Dry-run action",
    badge(formatLabel(action.status), "dry-run"),
    `${kv(
      [
        ["Action id", action.id],
        ["Summary", action.summary],
        ["Would execute", String(action.wouldExecute)],
        ["Performed effects", String(action.performedEffects.length)],
        ["Execution prevented", action.executionPreventedReason],
        ["Policy decision", action.policyDecisionId],
        ["Local demo result", "No action executed; approval does not execute."],
      ],
      {
        "Performed effects": "data-dry-run-effects",
        "Local demo result": "data-dry-run-local-result",
      },
    )}`,
  );
}

function renderAuditTimeline(state: UiStateModel): string {
  const items = state.auditTimeline.items.map(renderAuditItem).join("");

  return panel(
    "audit-timeline",
    "Audit timeline",
    badge("always visible", "safe"),
    `<p class="summary">${escapeHtml(state.auditTimeline.explanationSummary)}</p>
    <ol class="timeline" data-audit-timeline>${items}</ol>`,
  );
}

function renderGrantRow(grant: PermissionGrantUsageModel): string {
  return `<tr data-grant-row="${escapeHtml(grant.grantId)}">
    <td>${escapeHtml(grant.capabilityLabel)}<br><span class="summary">${escapeHtml(grant.grantId)}</span></td>
    <td>${escapeHtml(grant.scopeSummary)}</td>
    <td><span data-grant-state-for="${escapeHtml(grant.grantId)}">${badge(formatLabel(grant.state), grant.state === "granted" ? "safe" : "blocked")}</span></td>
    <td>
      <div class="controls">
        ${intentButton("Review", "review_permissions_requested", {
          target: "permission-lifecycle",
        })}
        ${intentButton("Revoke local", "revoke_permission_requested", {
          grantId: grant.grantId,
          tone: "danger",
          disabled: !grant.revocable,
        })}
      </div>
    </td>
  </tr>`;
}

function renderConsentRow(consent: ConsentStatus): string {
  const tone = consent.state === "granted" ? "safe" : "neutral";

  return `<tr>
    <td>${escapeHtml(consent.label)}<br><span class="summary">${escapeHtml(consent.capabilityId)}</span></td>
    <td>${badge(formatLabel(consent.state), tone)}</td>
    <td>${escapeHtml(consent.scope)}<br><span class="summary">${escapeHtml(consent.retentionSummary)}</span></td>
    <td>${escapeHtml(joinOrNone(consent.dataDestinations))}</td>
  </tr>`;
}

function renderPermissionPrompt(prompt: PermissionPromptModel): string {
  return `<section class="prompt-row" aria-label="${escapeHtml(prompt.title)}">
    <div class="badge-row">
      <span data-prompt-state-for="${escapeHtml(prompt.id)}">${badge(formatLabel(prompt.state), "review")}</span>
      ${badge(`risk: ${formatLabel(prompt.risk)}`, toneForRisk(prompt.risk))}
      ${badge("approval does not execute", "review")}
    </div>
    <h3>${escapeHtml(prompt.title)}</h3>
    <p class="summary">${escapeHtml(prompt.explanation)}</p>
    ${kv([
      ["Capability", prompt.capability],
      ["Requested scope", prompt.requestedScope],
      ["Destinations", joinOrNone(prompt.dataDestinations)],
      ["Retention", prompt.retentionSummary],
      ["Can deny", String(prompt.canDeny)],
      ["Can revoke after grant", String(prompt.canRevokeAfterGrant)],
      ["Approval does not execute", String(prompt.approvalDoesNotExecute)],
    ])}
    <div class="controls" aria-label="Local permission intent controls">
      ${intentButton(prompt.approveOnceLabel, "permission_response_submitted", {
        promptId: prompt.id,
        response: "approve_once",
        tone: "primary",
      })}
      ${intentButton(prompt.denyLabel, "permission_response_submitted", {
        promptId: prompt.id,
        response: "deny",
        tone: "danger",
      })}
    </div>
  </section>`;
}

function renderConfirmationReview(review: ConfirmationReviewModel): string {
  return `<section class="review-row" aria-label="${escapeHtml(review.title)}">
    <div class="badge-row">
      ${badge(formatLabel(review.policyOutcomeUiState), toneForPolicy(review.policyOutcome))}
      ${badge(`risk: ${formatLabel(review.action.risk)}`, toneForRisk(review.action.risk))}
      ${badge("approval does not execute", "review")}
      <span data-review-local-status-for="${escapeHtml(review.id)}">${badge("no local intent", "neutral")}</span>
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
      ["Scope", review.action.scope],
      ["Sensitivity", formatLabel(review.action.sensitivity)],
      ["Data boundary", formatLabel(review.action.dataBoundary)],
      ["Impacts", joinOrNone(review.action.impacts.map(formatLabel))],
      ["Destinations", joinOrNone(review.action.dataDestinations)],
      ["Retention", review.action.retentionSummary],
      ["Approval does not execute", String(review.approvalDoesNotExecute)],
    ])}
    ${renderReceiptSummary(review)}
    <div class="controls" aria-label="Local confirmation intent controls">
      ${renderConfirmationControl(review, review.controls.approve, "primary")}
      ${renderConfirmationControl(review, review.controls.deny, "danger")}
      ${renderConfirmationControl(review, review.controls.revoke, "review")}
      ${renderConfirmationControl(review, review.controls.pause, "review")}
    </div>
  </section>`;
}

function renderReceiptSummary(review: ConfirmationReviewModel): string {
  const receipt = review.receiptPreview;

  if (receipt === undefined) {
    return `<p class="summary local-state">No receipt preview is available. The UI still cannot convert this review into execution.</p>`;
  }

  return `<div class="local-state">
    <h3>Receipt preview</h3>
    ${kv([
      ["Preview id", receipt.id],
      ["Preview only", String(receipt.previewOnly)],
      ["Would execute", String(receipt.wouldExecute)],
      ["Performed effects", String(receipt.performedEffects.length)],
      [
        "Separate policy evaluation required",
        String(receipt.executionRequiresSeparatePolicyEvaluation),
      ],
    ])}
  </div>`;
}

function renderConfirmationControl(
  review: ConfirmationReviewModel,
  control: ConfirmationReviewControlModel,
  tone: "primary" | "review" | "danger",
): string {
  const receiptOptions =
    review.receiptPreview === undefined
      ? {}
      : { receiptPreviewId: review.receiptPreview.id };

  return intentButton(control.label, control.intentType, {
    reviewId: review.id,
    tone,
    disabled: !control.enabled,
    ...receiptOptions,
  });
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
      <p>Related: ${escapeHtml(joinOrNone(item.relatedIds))}. Sensitive details redacted: ${escapeHtml(String(item.sensitiveDetailsRedacted))}.</p>
    </div>
  </li>`;
}

function boundaryFlag(title: string, value: string): string {
  return `<div class="boundary-flag">
    <strong>${escapeHtml(title)}</strong>
    <span>${escapeHtml(value)}</span>
  </div>`;
}

function statusCard(
  title: string,
  value: string,
  options: { readonly rawValue?: boolean } = {},
): string {
  const renderedValue = options.rawValue === true ? value : escapeHtml(value);

  return `<div class="status-card">
    <strong>${escapeHtml(title)}</strong>
    <span>${renderedValue}</span>
  </div>`;
}

function panel(id: string, title: string, meta: string, body: string): string {
  return `<section class="panel" id="${escapeHtml(id)}" aria-label="${escapeHtml(title)}">
    <div class="panel-header">
      <h2>${escapeHtml(title)}</h2>
      <div class="badge-row">${meta}</div>
    </div>
    <div class="panel-body">${body}</div>
  </section>`;
}

function kv(
  rows: readonly (readonly [label: string, value: string])[],
  valueAttributes: Readonly<Record<string, string>> = {},
): string {
  return `<dl class="kv">${rows
    .map(([label, value]) => {
      const attribute = valueAttributes[label];
      const attributes = attribute === undefined ? "" : ` ${attribute}`;

      return `<dt>${escapeHtml(label)}</dt><dd${attributes}>${escapeHtml(value)}</dd>`;
    })
    .join("")}</dl>`;
}

function list(items: readonly string[]): string {
  return `<ul class="list">${items
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("")}</ul>`;
}

function intentButton(
  label: string,
  intentType: string,
  options: {
    readonly tone?: "primary" | "review" | "danger";
    readonly target?: string;
    readonly grantId?: string;
    readonly promptId?: string;
    readonly response?: string;
    readonly reviewId?: string;
    readonly receiptPreviewId?: string;
    readonly disabled?: boolean;
  } = {},
): string {
  const toneClass = options.tone === undefined ? "" : ` ${options.tone}`;
  const attributes = [
    `class="button${toneClass}"`,
    `type="button"`,
    `data-intent-type="${escapeHtml(intentType)}"`,
    `data-would-execute-action="false"`,
    options.target === undefined
      ? ""
      : `data-target="${escapeHtml(options.target)}"`,
    options.grantId === undefined
      ? ""
      : `data-grant-id="${escapeHtml(options.grantId)}"`,
    options.promptId === undefined
      ? ""
      : `data-prompt-id="${escapeHtml(options.promptId)}"`,
    options.response === undefined
      ? ""
      : `data-response="${escapeHtml(options.response)}"`,
    options.reviewId === undefined
      ? ""
      : `data-review-id="${escapeHtml(options.reviewId)}"`,
    options.receiptPreviewId === undefined
      ? ""
      : `data-receipt-preview-id="${escapeHtml(options.receiptPreviewId)}"`,
    options.disabled === true ? "disabled" : "",
  ]
    .filter((attribute) => attribute.length > 0)
    .join(" ");

  return `<button ${attributes}>${escapeHtml(label)}</button>`;
}

function badge(label: string, tone: Tone): string {
  const toneClass = tone === "neutral" ? "" : ` ${tone}`;

  return `<span class="badge${toneClass}">${escapeHtml(label)}</span>`;
}

function joinOrNone(items: readonly string[]): string {
  return items.length > 0 ? items.join(", ") : "none";
}

function toneForMode(mode: string): Tone {
  if (mode === "blocked") {
    return "blocked";
  }

  if (mode === "review_required") {
    return "review";
  }

  return "safe";
}

function toneForPolicy(outcome: string): Tone {
  if (outcome === "blocked") {
    return "blocked";
  }

  if (outcome === "requires_confirmation") {
    return "review";
  }

  return "safe";
}

function toneForAudit(outcome: string): Tone {
  if (outcome === "denied") {
    return "blocked";
  }

  if (outcome === "asked" || outcome === "dry_run") {
    return "dry-run";
  }

  return "safe";
}

function toneForRisk(risk: UiRiskLevel): Tone {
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

function renderLocalOnlyScript(): string {
  return `<script>
(() => {
  "use strict";

  const root = document.querySelector("[data-demo-root]");
  if (!root) {
    return;
  }

  const log = root.querySelector("[data-intent-log]");
  const lastIntent = root.querySelector("[data-last-intent]");
  const intentCount = root.querySelector("[data-intent-count]");
  const localMode = root.querySelector("[data-local-mode]");
  const effectCount = root.querySelector("[data-effect-count]");
  const dryRunEffects = root.querySelector("[data-dry-run-effects]");
  const dryRunLocalResult = root.querySelector("[data-dry-run-local-result]");
  let sequence = 0;

  const text = (node, value) => {
    if (node) {
      node.textContent = value;
    }
  };

  const badgeHtml = (label, tone) => {
    const span = document.createElement("span");
    span.className = tone === "neutral" ? "badge" : "badge " + tone;
    span.textContent = label;
    return span;
  };

  const replaceWithBadge = (selector, label, tone) => {
    const host = root.querySelector(selector);
    if (!host) {
      return;
    }

    host.replaceChildren(badgeHtml(label, tone));
  };

  const detailsFor = (button) => {
    const details = [];
    for (const [key, value] of Object.entries(button.dataset)) {
      if (
        key === "intentType" ||
        key === "target" ||
        key === "wouldExecuteAction"
      ) {
        continue;
      }

      details.push(key + "=" + value);
    }

    details.push("wouldExecuteAction=false");
    return details.join("; ");
  };

  const appendIntent = (button, intentType) => {
    sequence += 1;

    const empty = root.querySelector("[data-empty-log]");
    if (empty) {
      empty.remove();
    }

    const item = document.createElement("li");
    const stamp = new Date().toISOString();
    const details = detailsFor(button);
    const code = document.createElement("code");
    code.textContent =
      "#" + sequence + " " + intentType + " @ " + stamp + " (" + details + ")";
    item.append(code);
    log?.prepend(item);

    text(lastIntent, intentType);
    text(intentCount, String(sequence));
  };

  const scrollToTarget = (target) => {
    if (!target) {
      return;
    }

    const section = document.getElementById(target);
    if (section) {
      section.scrollIntoView({ block: "start", behavior: "smooth" });
    }

    for (const tab of root.querySelectorAll("[data-local-action='show_section']")) {
      tab.setAttribute("aria-pressed", String(tab.dataset.target === target));
    }
  };

  const updateLocalState = (button, intentType) => {
    if (intentType === "pause_requested") {
      text(localMode, "paused (local demo)");
      scrollToTarget(button.dataset.target);
      return;
    }

    if (intentType === "resume_requested") {
      text(localMode, "review required (local demo)");
      return;
    }

    if (intentType === "review_permissions_requested" || intentType === "review_audit_requested") {
      scrollToTarget(button.dataset.target);
      return;
    }

    if (intentType === "revoke_permission_requested" && button.dataset.grantId) {
      replaceWithBadge(
        "[data-grant-state-for='" + cssEscape(button.dataset.grantId) + "']",
        "revoked (local demo)",
        "blocked",
      );
      return;
    }

    if (intentType === "permission_response_submitted" && button.dataset.promptId) {
      const label =
        button.dataset.response === "approve_once"
          ? "approved once (local demo)"
          : "denied (local demo)";
      const tone = button.dataset.response === "approve_once" ? "safe" : "blocked";
      replaceWithBadge(
        "[data-prompt-state-for='" + cssEscape(button.dataset.promptId) + "']",
        label,
        tone,
      );
      return;
    }

    if (button.dataset.reviewId) {
      const labelByIntent = {
        approve_confirmation_requested:
          "approval intent emitted; no execution",
        deny_confirmation_requested: "denied locally; no execution",
        revoke_confirmation_requested: "revoked locally; no execution",
        pause_requested: "paused locally; no execution",
      };
      replaceWithBadge(
        "[data-review-local-status-for='" + cssEscape(button.dataset.reviewId) + "']",
        labelByIntent[intentType] ?? "intent emitted; no execution",
        intentType === "approve_confirmation_requested" ? "review" : "blocked",
      );
      text(effectCount, "0");
      text(dryRunEffects, "0");
      text(
        dryRunLocalResult,
        "Intent recorded locally. Approval does not execute; performed effects remain 0.",
      );
    }
  };

  const cssEscape = (value) => {
    if (window.CSS && typeof window.CSS.escape === "function") {
      return window.CSS.escape(value);
    }

    return String(value).replace(/['\\\\]/g, "\\\\$&");
  };

  root.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || button.disabled) {
      return;
    }

    if (button.dataset.localAction === "clear_intent_log") {
      sequence = 0;
      log?.replaceChildren();
      const item = document.createElement("li");
      item.dataset.emptyLog = "";
      item.textContent = "Local-only intent records will appear here.";
      log?.append(item);
      text(lastIntent, "none");
      text(intentCount, "0");
      return;
    }

    if (button.dataset.localAction === "show_section") {
      scrollToTarget(button.dataset.target);
      return;
    }

    const intentType = button.dataset.intentType;
    if (!intentType) {
      return;
    }

    appendIntent(button, intentType);
    updateLocalState(button, intentType);
  });
})();
</script>`;
}
