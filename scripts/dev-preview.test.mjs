import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
  createPreviewServer,
  defaultPreviewPort,
  describePreviewTarget,
  getPreviewFilePath,
  parsePreviewArgs,
  previewHost,
  previewRelativePath,
  safetyBoundaries,
  servedPreviewPaths,
  startPreviewServer,
} from "./dev-preview.mjs";

test("preview target is the checked-in interactive shell fixture", async () => {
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

test("server binds local-only and serves only the checked-in HTML", async () => {
  const preview = await startPreviewServer({ port: 0 });

  try {
    assert.equal(preview.host, previewHost);
    assert.match(preview.url, /^http:\/\/127\.0\.0\.1:\d+\/$/);
    assert.equal(preview.previewFilePath, getPreviewFilePath());

    const fixture = await readFile(preview.previewFilePath, "utf8");
    const response = await fetch(preview.url);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /text\/html/);
    assert.equal(await response.text(), fixture);

    const byName = await fetch(new URL("/index.html", preview.url));
    assert.equal(byName.status, 200);
    assert.equal(await byName.text(), fixture);
  } finally {
    await new Promise((resolveClose) => preview.server.close(resolveClose));
  }
});

test("server rejects methods and paths outside the fixture allowlist", async () => {
  const preview = await startPreviewServer({ port: 0 });

  try {
    const pathTraversal = await fetch(new URL("/../package.json", preview.url));
    assert.equal(pathTraversal.status, 404);

    const arbitraryAsset = await fetch(new URL("/package.json", preview.url));
    assert.equal(arbitraryAsset.status, 404);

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
    const response = await fetch(preview.url, { method: "HEAD" });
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

test("createPreviewServer defaults to the checked-in fixture", () => {
  createPreviewServer();

  assert.deepEqual(servedPreviewPaths, ["/", "/index.html"]);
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
