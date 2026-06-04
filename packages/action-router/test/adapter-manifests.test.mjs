import assert from "node:assert/strict";
import test from "node:test";

import { createInputSummary } from "@vigilith/actions";
import { MockActivityWatchAdapter } from "../../../adapters/activitywatch/src/index.ts";
import { MockHermesAdapter } from "../../../adapters/hermes/src/index.ts";
import { MockHomeAssistantAdapter } from "../../../adapters/home-assistant/src/index.ts";
import { MockMcpAdapter } from "../../../adapters/mcp/src/index.ts";
import { MockNodeRedAdapter } from "../../../adapters/node-red/src/index.ts";
import { MockOpenInterpreterExternalAdapter } from "../../../adapters/open-interpreter/src/index.ts";
import { MockOpenClawAdapter } from "../../../adapters/openclaw/src/index.ts";
import { MockScreenpipeAdapter } from "../../../adapters/screenpipe/src/index.ts";

const adapters = [
  new MockHermesAdapter(),
  new MockOpenClawAdapter(),
  new MockMcpAdapter(),
  new MockScreenpipeAdapter(),
  new MockActivityWatchAdapter(),
  new MockHomeAssistantAdapter(() => "2026-06-04T12:00:00.000Z"),
  new MockNodeRedAdapter(),
  new MockOpenInterpreterExternalAdapter(),
];

test("every adapter manifest requires policy and forbids bypass", () => {
  for (const adapter of adapters) {
    const manifest = adapter.getCapabilityManifest();

    assert.equal(manifest.policy.evaluationRequired, true);
    assert.equal(manifest.policy.bypassAllowed, false);
    assert.equal(manifest.requiresConfirmation, true);
    assert.equal(manifest.execution.mode, "dry_run_only");
    assert.equal(manifest.execution.realExecutionAvailable, false);
    assert.ok(manifest.supportedActionKinds.length > 0);
  }
});

test("every adapter manifest declares a mock-only data boundary", () => {
  for (const adapter of adapters) {
    const boundary = adapter.getCapabilityManifest().dataBoundary;

    assert.equal(boundary.mode, "mock_only");
    assert.equal(boundary.externalIo, false);
    assert.equal(boundary.retainsInput, false);
    assert.equal(boundary.acceptsRawSensitiveInput, false);
  }
});

test("action-like adapter methods remain dry-run and never execute", async () => {
  const inputSummary = createInputSummary({ fieldCount: 1 });
  const results = [
    await adapters[0].submit({
      actionId: "action-hermes",
      purpose: "Test a safe dry run.",
      inputSummary,
    }),
    await adapters[1].submit({
      actionId: "action-openclaw",
      purpose: "Test a safe dry run.",
      inputSummary,
    }),
    await adapters[2].callTool({
      actionId: "action-mcp",
      toolName: "mock-tool",
      purpose: "Test a safe dry run.",
      inputSummary,
    }),
    await adapters[5].callService({
      actionId: "action-home-assistant",
      domain: "mock",
      service: "mock",
      purpose: "Test a safe dry run.",
      inputSummary,
    }),
    await adapters[6].invoke({
      actionId: "action-node-red",
      flowId: "mock-flow",
      purpose: "Test a safe dry run.",
      inputSummary,
    }),
    await adapters[7].run({
      actionId: "action-open-interpreter",
      purpose: "Test a safe dry run.",
      inputSummary,
    }),
  ];

  for (const result of results) {
    assert.equal(result.status, "dry_run");
    assert.equal(result.executed, false);
  }
});

test("observation adapter methods return empty or explicitly mock data", async () => {
  assert.deepEqual(await adapters[3].query("2026-06-04T00:00:00.000Z"), []);
  assert.deepEqual(
    await adapters[4].queryEvents("2026-06-04T00:00:00.000Z"),
    [],
  );
  assert.deepEqual(await adapters[5].getState("mock.entity"), {
    entityId: "mock.entity",
    state: "mock-unavailable",
    observedAt: "2026-06-04T12:00:00.000Z",
    source: "mock",
  });
});
