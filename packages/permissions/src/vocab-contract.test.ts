import type {
  ActionImpact,
  DataBoundary,
  DataSensitivity,
  PolicyOutcome,
  RiskLevel,
} from "./index.js";

const risk: RiskLevel = "critical";
const sensitivity: DataSensitivity = "highly_sensitive";
const boundary: DataBoundary = "local_persistent";
const outcome: PolicyOutcome = "requires_confirmation";
const impact: ActionImpact = "privacy_sensitive";

// @ts-expect-error Unknown/unclassified is not a risk level.
const invalidRisk: RiskLevel = "unknown";

// @ts-expect-error Sensitivity uses the underscore form.
const invalidSensitivity: DataSensitivity = "highly-sensitive";

// @ts-expect-error Unknown is not a data boundary.
const invalidBoundary: DataBoundary = "unknown";

// @ts-expect-error Unknown is not a policy outcome.
const invalidOutcome: PolicyOutcome = "unknown";

// @ts-expect-error Unclassified is not an action impact.
const invalidImpact: ActionImpact = "unclassified";

void [
  risk,
  sensitivity,
  boundary,
  outcome,
  impact,
  invalidRisk,
  invalidSensitivity,
  invalidBoundary,
  invalidOutcome,
  invalidImpact,
];
