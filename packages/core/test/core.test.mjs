import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import ts from "typescript";

async function loadTypeScriptModule(relativePath) {
  const sourceUrl = new URL(relativePath, import.meta.url);
  const source = await readFile(sourceUrl, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: sourceUrl.pathname,
  });
  const encoded = Buffer.from(output.outputText).toString("base64");

  return import(`data:text/javascript;base64,${encoded}`);
}

const { MockDecisionLoop } = await loadTypeScriptModule(
  "../src/mock-decision-loop.ts",
);
const { NoopMemoryStore } = await loadTypeScriptModule(
  "../src/noop-memory-store.ts",
);

const snapshot = {
  id: "context-1",
  createdAt: "2026-06-04T00:00:00.000Z",
  purpose: "unit-test",
  sensitivity: "public",
  provenance: [],
  context: { summary: "bounded test context" },
};

test("MockDecisionLoop returns queued decisions in order", async () => {
  const first = {
    id: "decision-1",
    decidedAt: "2026-06-04T00:00:01.000Z",
    mode: "suggest",
    confidence: 0.8,
    rationale: "A test suggestion is useful.",
    suggestion: "Review the test.",
  };
  const second = {
    id: "decision-2",
    decidedAt: "2026-06-04T00:00:02.000Z",
    mode: "stay-quiet",
    confidence: 0.9,
    rationale: "No interruption is needed.",
  };
  const loop = new MockDecisionLoop([first]);

  loop.enqueue(second);

  assert.deepEqual(await loop.decide(snapshot), first);
  assert.deepEqual(await loop.decide(snapshot), second);
});

test("MockDecisionLoop defaults to a deterministic quiet decision", async () => {
  const loop = new MockDecisionLoop();

  assert.deepEqual(await loop.decide(snapshot), {
    id: "context-1:mock-stay-quiet",
    decidedAt: snapshot.createdAt,
    mode: "stay-quiet",
    confidence: 1,
    rationale: "No mock decision was queued.",
  });
});

test("NoopMemoryStore never retains records", async () => {
  const store = new NoopMemoryStore();

  await store.remember({ id: "memory-1", content: "sensitive" });
  assert.deepEqual(await store.recall({ scope: "test" }), []);
  await store.forget("memory-1");
  assert.deepEqual(await store.recall({ scope: "test" }), []);
});
