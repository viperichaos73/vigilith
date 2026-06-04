import assert from "node:assert/strict";
import test from "node:test";

import { desktopSecurityNotes } from "../src/security-notes.ts";

test("desktop security notes make placeholder boundaries visible", () => {
  const combinedDetails = desktopSecurityNotes
    .map((note) => `${note.title} ${note.detail}`)
    .join(" ");

  assert.match(combinedDetails, /No Electron, Tauri/i);
  assert.match(combinedDetails, /synthetic/i);
  assert.match(combinedDetails, /policy evaluation/i);
  assert.match(combinedDetails, /does not persist/i);
});
