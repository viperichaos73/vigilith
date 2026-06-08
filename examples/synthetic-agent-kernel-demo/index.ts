import {
  runSyntheticAgentKernel,
  runSyntheticAgentKernelSummary,
} from "../../packages/integration-contract/src/index.js";
import type {
  SyntheticAgentKernelResult,
  SyntheticAgentKernelSummary,
} from "../../packages/integration-contract/src/index.js";

export const syntheticAgentKernelResult: Promise<SyntheticAgentKernelResult> =
  runSyntheticAgentKernel();

export const syntheticAgentKernelSummary: Promise<SyntheticAgentKernelSummary> =
  runSyntheticAgentKernelSummary();

export const syntheticAgentKernelCompactView =
  syntheticAgentKernelSummary.then((summary) => ({
    dataSource: summary.dataSource,
    policyOutcome: summary.policyOutcome,
    taskGraphStatus: summary.taskGraphStatus,
    executed: summary.executed,
    performedEffects: summary.performedEffects,
    policyEvaluationRequired: summary.policyEvaluationRequired,
    rawSensitiveContentIncluded: summary.rawSensitiveContentIncluded,
    invocationCounts: {
      routeCalls: summary.routeCalls,
      modelInvocationCount: summary.modelInvocationCount,
      adapterInvocationCount: summary.adapterInvocationCount,
      externalRuntimeInvocationCount:
        summary.externalRuntimeInvocationCount,
      executorInvocationCount: summary.executorInvocationCount,
    },
  }));
