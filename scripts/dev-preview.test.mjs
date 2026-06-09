import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import {
  createPreviewServer,
  defaultPreviewPort,
  describePreviewTargets,
  describePreviewTarget,
  getPreviewFixtureByPath,
  getPreviewFilePath,
  parsePreviewArgs,
  previewFixtures,
  previewHost,
  previewRelativePath,
  safetyBoundaries,
  servedPreviewPaths,
  startPreviewServer,
} from "./dev-preview.mjs";

const execFileAsync = promisify(execFile);
const runnerPath = fileURLToPath(new URL("./dev-preview.mjs", import.meta.url));

test("preview targets are the checked-in fixture allowlist", async () => {
  const description = await describePreviewTargets();

  assert.deepEqual(
    description.targets.map((target) => ({
      id: target.id,
      routes: target.routes,
      relativePath: target.relativePath,
    })),
    [
      {
        id: "interactive",
        routes: ["/", "/interactive"],
        relativePath: "examples/local-interactive-dev-ui-shell/index.html",
      },
      {
        id: "agent-kernel",
        routes: ["/agent-kernel"],
        relativePath: "examples/local-agent-kernel-inspector/index.html",
      },
      {
        id: "synthetic",
        routes: ["/synthetic"],
        relativePath: "examples/local-synthetic-dev-ui/index.html",
      },
      {
        id: "readiness",
        routes: ["/readiness"],
        relativePath: "examples/local-readiness-dashboard/index.html",
      },
    ],
  );
  assert.deepEqual(servedPreviewPaths, [
    "/",
    "/interactive",
    "/agent-kernel",
    "/synthetic",
    "/readiness",
  ]);
  assert.deepEqual(description.safetyBoundaries, safetyBoundaries);

  for (const target of description.targets) {
    assert.equal(target.filePath.endsWith(target.relativePath), true);
    assert.equal(target.fileUrl.startsWith("file:"), true);
    assert.match(target.openInstruction, /Open .*index\.html directly/);
  }
});

test("legacy preview target helpers still describe the interactive fixture", async () => {
  const target = await describePreviewTarget();

  assert.equal(
    target.filePath.endsWith(previewRelativePath),
    true,
    target.filePath,
  );
  assert.equal(target.fileUrl.startsWith("file:"), true);
  assert.match(target.openInstruction, /Open .*index\.html directly/);
  assert.deepEqual(target.safetyBoundaries, safetyBoundaries);
});

test("server binds local-only and serves only checked-in HTML fixtures", async () => {
  const preview = await startPreviewServer({ port: 0 });

  try {
    assert.equal(preview.host, previewHost);
    assert.match(preview.url, /^http:\/\/127\.0\.0\.1:\d+\/$/);
    assert.equal(preview.previewFilePath, getPreviewFilePath());
    assert.equal(preview.targets.length, previewFixtures.length);

    for (const target of preview.targets) {
      const fixture = await readFile(target.filePath, "utf8");

      for (const route of target.routes) {
        const response = await fetch(new URL(route, preview.url));
        assert.equal(response.status, 200, route);
        assert.match(response.headers.get("content-type") ?? "", /text\/html/);
        assert.equal(await response.text(), fixture, route);
      }
    }
  } finally {
    await new Promise((resolveClose) => preview.server.close(resolveClose));
  }
});

test("server refuses non-local bind hosts", async () => {
  await assert.rejects(
    () => startPreviewServer({ host: "0.0.0.0", port: 0 }),
    /Dev preview must bind local-only to 127\.0\.0\.1/,
  );
});

test("server rejects methods and paths outside the fixture allowlist", async () => {
  const preview = await startPreviewServer({ port: 0 });

  try {
    const pathTraversal = await fetch(new URL("/../package.json", preview.url));
    assert.equal(pathTraversal.status, 404);

    const encodedPathTraversal = await fetch(
      new URL("/%2e%2e/package.json", preview.url),
    );
    assert.equal(encodedPathTraversal.status, 404);

    const arbitraryAsset = await fetch(new URL("/package.json", preview.url));
    assert.equal(arbitraryAsset.status, 404);

    const legacyIndex = await fetch(new URL("/index.html", preview.url));
    assert.equal(legacyIndex.status, 404);

    const routePrefix = await fetch(new URL("/interactive/", preview.url));
    assert.equal(routePrefix.status, 404);

    const post = await fetch(preview.url, { method: "POST" });
    assert.equal(post.status, 405);
    assert.equal(post.headers.get("allow"), "GET, HEAD");
  } finally {
    await new Promise((resolveClose) => preview.server.close(resolveClose));
  }
});

test("preview server exposes static HTML headers without persistence", async () => {
  const preview = await startPreviewServer({ port: 0 });

  try {
    const response = await fetch(new URL("/agent-kernel", preview.url), {
      method: "HEAD",
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    assert.match(
      response.headers.get("content-security-policy") ?? "",
      /default-src 'none'/,
    );
  } finally {
    await new Promise((resolveClose) => preview.server.close(resolveClose));
  }
});

test("runner source does not call external services, adapters, or actions", async () => {
  const source = await readFile(new URL("./dev-preview.mjs", import.meta.url), {
    encoding: "utf8",
  });

  assert.doesNotMatch(source, /\bfetch\s*\(/);
  assert.doesNotMatch(source, /\bWebSocket\b/);
  assert.doesNotMatch(source, /from\s+["'][^"']*adapters\//);
  assert.doesNotMatch(source, /from\s+["'][^"']*services\//);
  assert.doesNotMatch(source, /from\s+["'][^"']*actions\//);
  assert.doesNotMatch(source, /\bnavigator\./);
  assert.doesNotMatch(source, /\blocalStorage\b|\bsessionStorage\b/);
  assert.doesNotMatch(source, /\bdocument\.cookie\b/);
});

test("createPreviewServer defaults to the checked-in fixture allowlist", () => {
  createPreviewServer();

  assert.deepEqual(servedPreviewPaths, [
    "/",
    "/interactive",
    "/agent-kernel",
    "/synthetic",
    "/readiness",
  ]);
  assert.equal(getPreviewFixtureByPath("/")?.id, "interactive");
  assert.equal(getPreviewFixtureByPath("/interactive")?.id, "interactive");
  assert.equal(getPreviewFixtureByPath("/agent-kernel")?.id, "agent-kernel");
  assert.equal(getPreviewFixtureByPath("/synthetic")?.id, "synthetic");
  assert.equal(getPreviewFixtureByPath("/readiness")?.id, "readiness");
  assert.equal(getPreviewFixtureByPath("/index.html"), null);
});

test("argument parser keeps preview local and explicit", () => {
  assert.deepEqual(parsePreviewArgs([]), {
    mode: "serve",
    port: defaultPreviewPort,
  });
  assert.deepEqual(parsePreviewArgs(["--file"]), {
    mode: "file",
    port: defaultPreviewPort,
  });
  assert.deepEqual(parsePreviewArgs(["--port", "0"]), {
    mode: "serve",
    port: 0,
  });
  assert.deepEqual(parsePreviewArgs(["--port=4174"]), {
    mode: "serve",
    port: 4174,
  });
  assert.throws(() => parsePreviewArgs(["--host", "0.0.0.0"]), /Unknown/);
});

test("--file prints every fixture path and the safety boundary", async () => {
  const { stdout, stderr } = await execFileAsync(process.execPath, [
    runnerPath,
    "--file",
  ]);

  assert.equal(stderr, "");
  assert.match(stdout, /Vigilith local dev preview fixtures/);
  assert.match(stdout, /Routes: \/, \/interactive/);
  assert.match(stdout, /Routes: \/agent-kernel/);
  assert.match(stdout, /Routes: \/synthetic/);
  assert.match(stdout, /Routes: \/readiness/);
  assert.match(
    stdout,
    /Checked-in fixture: examples\/local-interactive-dev-ui-shell\/index\.html/,
  );
  assert.match(
    stdout,
    /Checked-in fixture: examples\/local-agent-kernel-inspector\/index\.html/,
  );
  assert.match(
    stdout,
    /Checked-in fixture: examples\/local-synthetic-dev-ui\/index\.html/,
  );
  assert.match(
    stdout,
    /Checked-in fixture: examples\/local-readiness-dashboard\/index\.html/,
  );
  assert.match(stdout, /File URL: file:/);
  assert.match(stdout, /Safety boundary:/);
  assert.match(stdout, /checked-in static HTML fixtures only/);
  assert.match(stdout, /only the fixed preview route allowlist is served/);
});
