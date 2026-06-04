import { createDesktopAppShell } from "./app-shell.js";
import { createSyntheticAmbientFlow } from "./synthetic-ambient-flow.js";

export function createSyntheticAmbientDesktopDemo() {
  const flow = createSyntheticAmbientFlow();

  return {
    flow,
    shell: createDesktopAppShell(flow.uiState, "review_required"),
  } as const;
}
