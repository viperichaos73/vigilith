import assert from "node:assert/strict";
import test from "node:test";

import {
  runSyntheticModelApiReadiness,
  runSyntheticModelApiReadinessSummary,
} from "../src/index.ts";

const noEffectSafety = {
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
};

function assertNoEffects(result, label = result.scenario) {
  assert.equal(result.readyForRealProviderInvocation, false, label);
  assert.equal(result.safety.modelInvocationPerformed, false, label);
  assert.equal(result.safety.providerInvoked, false, label);
  assert.equal(result.safety.externalIo, false, label);
  assert.equal(result.safety.networkCalled, false, label);
  assert.equal(result.safety.persisted, false, label);
  assert.equal(result.safety.secretMaterialReturned, false, label);
  assert.equal(result.safety.rawSecretIncluded, false, label);
  assert.equal(result.safety.secretStoreConnected, false, label);
  assert.equal(result.safety.actionExecuted, false, label);
  assert.deepEqual(result.safety.performedEffects, [], label);

  assert.equal(result.modelRequestPipeline.modelInvocationPerformed, false, label);
  assert.equal(result.modelRequestPipeline.providerInvoked, false, label);
  assert.equal(result.modelRequestPipeline.externalIo, false, label);
  assert.equal(result.modelRequestPipeline.networkCalled, false, label);
  assert.equal(result.modelRequestPipeline.actionExecuted, false, label);
  assert.deepEqual(result.modelRequestPipeline.performedEffects, [], label);

  if (result.secretAccessDecision !== null) {
    assert.equal(result.secretAccessDecision.rawSecretIncluded, false, label);
    assert.equal(result.secretAccessDecision.secretMaterialReturned, false, label);
    assert.equal(result.secretAccessDecision.environmentRead, false, label);
    assert.equal(result.secretAccessDecision.fileRead, false, label);
    assert.equal(result.secretAccessDecision.osKeychainRead, false, label);
    assert.equal(result.secretAccessDecision.secretStoreConnected, false, label);
    assert.equal(result.secretAccessDecision.networkAccess, false, label);
  }

  if (result.adapterEvaluation !== null) {
    assert.equal(result.adapterEvaluation.modelInvocationPerformed, false, label);
    assert.equal(result.adapterEvaluation.externalIo, false, label);
    assert.equal(result.adapterEvaluation.networkCalled, false, label);
    assert.equal(result.adapterEvaluation.acceptsRawPrompt, false, label);
    assert.equal(result.adapterEvaluation.acceptsFullContext, false, label);
    assert.equal(result.adapterEvaluation.acceptsCredentialMaterial, false, label);
    assert.equal(result.adapterEvaluation.acceptsBearerMaterial, false, label);
    assert.equal(result.adapterEvaluation.canPerformRealInvocation, false, label);
    assert.equal(result.adapterEvaluation.realInvocationAvailable, false, label);
  }
}

test("model API readiness contract reaches mock-only adapter evaluation without invoking provider", async () => {
  const result = await runSyntheticModelApiReadiness();

  assert.equal(result.dataSource, "synthetic_metadata_only");
  assert.equal(result.scenario, "ready");
  assert.equal(result.status, "ready_for_mock_only_adapter");
  assert.equal(result.failureStage, null);
  assert.equal(result.readyForRealProviderInvocation, false);
  assert.equal(result.modelPolicyDecision.outcome, "allowed");
  assert.equal(result.modelRequestPipeline.ok, true);
  assert.equal(result.modelRequestPipeline.request.policyEvaluationRequired, true);
  assert.equal(result.modelRequestPipeline.request.policy.outcome, "allowed");
  assert.equal(result.modelRequestPipeline.request.redaction.redacted, true);
  assert.equal(
    result.modelRequestPipeline.request.redaction.rawPromptIncluded,
    false,
  );
  assert.equal(
    result.modelRequestPipeline.request.redaction.credentialMaterialIncluded,
    false,
  );
  assert.equal(result.modelRequestPipeline.request.inputSummary.redacted, true);
  assert.equal(
    result.modelRequestPipeline.request.inputSummary.containsRawSensitiveInput,
    false,
  );
  assert.equal(result.secretAccessDecision.outcome, "allowed");
  assert.equal(result.secretAccessDecision.reason, "secret_access_allowed");
  assert.equal(result.secretAccessDecision.secretReference.opaque, true);
  assert.equal(result.secretAccessDecision.secretReference.rawSecretIncluded, false);
  assert.equal(
    result.secretAccessDecision.secretReference.secretMaterialReturned,
    false,
  );
  assert.equal(result.adapterManifest.mode, "mock_only");
  assert.equal(result.adapterEvaluation.status, "accepted");
  assert.equal(result.adapterEvaluation.reason, "mock_only_request_accepted");
  assert.equal(result.adapterEvaluation.canAcceptMockOnlyRequest, true);
  assert.deepEqual(result.safety, {
    ...noEffectSafety,
    modelRequestCreated: true,
    secretAccessAllowed: true,
    adapterAccepted: true,
  });
  assertNoEffects(result);
});

test("model API readiness summary keeps the no-effect contract reusable", async () => {
  const summary = await runSyntheticModelApiReadinessSummary();

  assert.deepEqual(summary, {
    ...noEffectSafety,
    modelRequestCreated: true,
    secretAccessAllowed: true,
    adapterAccepted: true,
  });
});

test("model API readiness fails closed before provider invocation", async () => {
  const cases = [
    {
      scenario: "missing_grant",
      status: "blocked",
      failureStage: "policy",
      policyOutcome: "blocked",
      policyReason: "no_active_matching_permission_grant",
      pipelineStatus: "blocked",
      pipelineOk: false,
      pipelineReason: "policy_outcome_not_allowed",
      secretAccessDecision: null,
      adapterEvaluation: null,
    },
    {
      scenario: "revoked_grant",
      status: "blocked",
      failureStage: "policy",
      policyOutcome: "blocked",
      policyReason: "no_active_matching_permission_grant",
      pipelineStatus: "blocked",
      pipelineOk: false,
      pipelineReason: "policy_outcome_not_allowed",
      secretAccessDecision: null,
      adapterEvaluation: null,
    },
    {
      scenario: "expired_grant",
      status: "blocked",
      failureStage: "policy",
      policyOutcome: "blocked",
      policyReason: "no_active_matching_permission_grant",
      pipelineStatus: "blocked",
      pipelineOk: false,
      pipelineReason: "policy_outcome_not_allowed",
      secretAccessDecision: null,
      adapterEvaluation: null,
    },
    {
      scenario: "future_grant",
      status: "blocked",
      failureStage: "policy",
      policyOutcome: "blocked",
      policyReason: "no_active_matching_permission_grant",
      pipelineStatus: "blocked",
      pipelineOk: false,
      pipelineReason: "policy_outcome_not_allowed",
      secretAccessDecision: null,
      adapterEvaluation: null,
    },
    {
      scenario: "retention_mismatch",
      status: "blocked",
      failureStage: "policy",
      policyOutcome: "blocked",
      policyReason: "no_active_matching_permission_grant",
      pipelineStatus: "blocked",
      pipelineOk: false,
      pipelineReason: "policy_outcome_not_allowed",
      secretAccessDecision: null,
      adapterEvaluation: null,
    },
    {
      scenario: "data_boundary_mismatch",
      status: "blocked",
      failureStage: "policy",
      policyOutcome: "blocked",
      policyReason: "no_active_matching_permission_grant",
      pipelineStatus: "blocked",
      pipelineOk: false,
      pipelineReason: "policy_outcome_not_allowed",
      secretAccessDecision: null,
      adapterEvaluation: null,
    },
    {
      scenario: "sensitivity_mismatch",
      status: "blocked",
      failureStage: "policy",
      policyOutcome: "blocked",
      policyReason: "no_active_matching_permission_grant",
      pipelineStatus: "blocked",
      pipelineOk: false,
      pipelineReason: "policy_outcome_not_allowed",
      secretAccessDecision: null,
      adapterEvaluation: null,
    },
    {
      scenario: "policy_blocked",
      status: "blocked",
      failureStage: "policy",
      policyOutcome: "blocked",
      policyReason: "policy_blocks_action",
      pipelineStatus: "blocked",
      pipelineOk: false,
      pipelineReason: "policy_outcome_not_allowed",
      secretAccessDecision: null,
      adapterEvaluation: null,
    },
    {
      scenario: "requires_confirmation",
      status: "requires_confirmation",
      failureStage: "policy",
      policyOutcome: "requires_confirmation",
      policyReason: "fresh_exact_confirmation_required",
      pipelineStatus: "requires_confirmation",
      pipelineOk: false,
      pipelineReason: "policy_outcome_not_allowed",
      secretAccessDecision: null,
      adapterEvaluation: null,
    },
    {
      scenario: "confirmation_missing_receipt",
      status: "requires_confirmation",
      failureStage: "policy",
      policyOutcome: "requires_confirmation",
      policyReason: "fresh_exact_confirmation_required",
      pipelineStatus: "requires_confirmation",
      pipelineOk: false,
      pipelineReason: "policy_outcome_not_allowed",
      secretAccessDecision: null,
      adapterEvaluation: null,
    },
    {
      scenario: "raw_prompt",
      status: "blocked",
      failureStage: "model_request_pipeline",
      policyOutcome: "allowed",
      policyReason: "active_grant_and_policy_allow_action",
      pipelineStatus: "blocked",
      pipelineOk: false,
      pipelineReason: "forbidden_raw_input_field",
      secretAccessDecision: null,
      adapterEvaluation: null,
    },
    {
      scenario: "raw_secret",
      status: "blocked",
      failureStage: "credential_boundary",
      policyOutcome: "allowed",
      policyReason: "active_grant_and_policy_allow_action",
      pipelineStatus: "created",
      pipelineOk: true,
      pipelineReason: "model_request_created",
      secretReason: "forbidden_raw_secret_material",
      adapterEvaluation: null,
    },
    {
      scenario: "policy_stale",
      status: "blocked",
      failureStage: "credential_boundary",
      policyOutcome: "allowed",
      policyReason: "active_grant_and_policy_allow_action",
      pipelineStatus: "created",
      pipelineOk: true,
      pipelineReason: "model_request_created",
      secretReason: "policy_evaluation_stale",
      adapterEvaluation: null,
    },
    {
      scenario: "policy_bypass_attempt",
      status: "blocked",
      failureStage: "credential_boundary",
      policyOutcome: "allowed",
      policyReason: "active_grant_and_policy_allow_action",
      pipelineStatus: "created",
      pipelineOk: true,
      pipelineReason: "model_request_created",
      secretReason: "policy_bypass_attempt",
      adapterEvaluation: null,
    },
    {
      scenario: "adapter_unavailable",
      status: "blocked",
      failureStage: "adapter_manifest",
      policyOutcome: "allowed",
      policyReason: "active_grant_and_policy_allow_action",
      pipelineStatus: "created",
      pipelineOk: true,
      pipelineReason: "model_request_created",
      secretReason: "secret_access_allowed",
      adapterReason: "provider_unavailable",
    },
    {
      scenario: "malformed_manifest",
      status: "blocked",
      failureStage: "adapter_manifest",
      policyOutcome: "allowed",
      policyReason: "active_grant_and_policy_allow_action",
      pipelineStatus: "created",
      pipelineOk: true,
      pipelineReason: "model_request_created",
      secretReason: "secret_access_allowed",
      adapterReason: "manifest_malformed",
    },
    {
      scenario: "provider_manifest_paused",
      status: "blocked",
      failureStage: "adapter_manifest",
      policyOutcome: "allowed",
      policyReason: "active_grant_and_policy_allow_action",
      pipelineStatus: "created",
      pipelineOk: true,
      pipelineReason: "model_request_created",
      secretReason: "secret_access_allowed",
      adapterReason: "provider_paused",
    },
    {
      scenario: "provider_manifest_revoked",
      status: "blocked",
      failureStage: "adapter_manifest",
      policyOutcome: "allowed",
      policyReason: "active_grant_and_policy_allow_action",
      pipelineStatus: "created",
      pipelineOk: true,
      pipelineReason: "model_request_created",
      secretReason: "secret_access_allowed",
      adapterReason: "provider_revoked",
    },
    {
      scenario: "provider_manifest_blocked",
      status: "blocked",
      failureStage: "adapter_manifest",
      policyOutcome: "allowed",
      policyReason: "active_grant_and_policy_allow_action",
      pipelineStatus: "created",
      pipelineOk: true,
      pipelineReason: "model_request_created",
      secretReason: "secret_access_allowed",
      adapterReason: "provider_blocked",
    },
  ];

  for (const expected of cases) {
    const result = await runSyntheticModelApiReadiness({
      scenario: expected.scenario,
    });

    assert.equal(result.status, expected.status, expected.scenario);
    assert.equal(result.failureStage, expected.failureStage, expected.scenario);
    assert.equal(
      result.modelPolicyDecision.outcome,
      expected.policyOutcome,
      expected.scenario,
    );
    assert.equal(
      result.modelPolicyDecision.reason,
      expected.policyReason,
      expected.scenario,
    );
    assert.equal(
      result.modelRequestPipeline.ok,
      expected.pipelineOk,
      expected.scenario,
    );
    assert.equal(
      result.modelRequestPipeline.status,
      expected.pipelineStatus,
      expected.scenario,
    );
    assert.equal(
      result.modelRequestPipeline.reason,
      expected.pipelineReason,
      expected.scenario,
    );

    if (expected.secretAccessDecision === null) {
      assert.equal(result.secretAccessDecision, null, expected.scenario);
    } else {
      assert.equal(
        result.secretAccessDecision.reason,
        expected.secretReason,
        expected.scenario,
      );
    }

    if (expected.adapterEvaluation === null) {
      assert.equal(result.adapterEvaluation, null, expected.scenario);
    } else {
      assert.equal(
        result.adapterEvaluation.reason,
        expected.adapterReason,
        expected.scenario,
      );
      assert.equal(
        result.adapterEvaluation.status,
        "blocked",
        expected.scenario,
      );
    }

    assert.equal(
      result.safety.modelRequestCreated,
      result.modelRequestPipeline.ok,
      expected.scenario,
    );
    assert.equal(
      result.safety.secretAccessAllowed,
      result.secretAccessDecision?.outcome === "allowed",
      expected.scenario,
    );
    assert.equal(
      result.safety.adapterAccepted,
      result.adapterEvaluation?.status === "accepted",
      expected.scenario,
    );
    assertNoEffects(result, expected.scenario);
  }
});
