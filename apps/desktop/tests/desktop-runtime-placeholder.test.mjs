import assert from "node:assert/strict";
import test from "node:test";

import { createDesktopRuntimePlaceholder } from "../src/desktop-runtime-placeholder.ts";

test("desktop runtime placeholder disables sensitive capabilities", () => {
  const runtime = createDesktopRuntimePlaceholder();

  assert.equal(runtime.status, "not_implemented");
  assert.equal(runtime.canExecuteActions, false);
  assert.equal(runtime.persistsData, false);
  assert.equal(runtime.transmitsData, false);

  for (const capability of [
    "screen_capture",
    "camera_access",
    "microphone_access",
    "automatic_clicking",
    "external_messaging",
    "payments",
    "file_deletion",
    "system_settings",
    "network_transmission",
  ]) {
    assert.ok(runtime.blockedCapabilities.includes(capability));
  }
});
