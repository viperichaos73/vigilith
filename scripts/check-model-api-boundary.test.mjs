import assert from "node:assert/strict";
import test from "node:test";

import {
  checkModelApiBoundary,
  discoverBoundaryFiles,
  forbiddenModelApiBoundaryRules,
  scanModelApiBoundarySource,
} from "./check-model-api-boundary.mjs";

test("repository model API boundary runtime sources contain no real API capability", async () => {
  const result = await checkModelApiBoundary();

  assert.equal(result.violations.length, 0);
  assert.equal(result.fileCount > 0, true);
  assert.equal(
    result.files.some((filePath) =>
      filePath.endsWith("adapters/model-api/src/index.ts"),
    ),
    true,
  );
});

test("scan scope includes provider-neutral package runtime and model API adapter runtime only", async () => {
  const files = await discoverBoundaryFiles();
  const relativeFiles = files.map((filePath) =>
    filePath.replace(`${process.cwd()}/`, ""),
  );

  assert.equal(
    relativeFiles.some((filePath) =>
      filePath === "packages/model-provider/src/index.ts",
    ),
    true,
  );
  assert.equal(
    relativeFiles.some((filePath) =>
      filePath === "adapters/model-api/src/index.ts",
    ),
    true,
  );
  assert.equal(
    relativeFiles.some((filePath) => filePath.includes("/test/")),
    false,
  );
  assert.equal(
    relativeFiles.some((filePath) => filePath.endsWith(".test.mjs")),
    false,
  );
  assert.equal(
    relativeFiles.some((filePath) => filePath.startsWith("docs/")),
    false,
  );
});

test("scanner rejects model API transport credential and provider SDK capabilities", () => {
  const source = `
    import OpenAI from "openai";
    import { request } from "node:https";
    const apiKey = process.env.OPENAI_API_KEY;
    const client = new OpenAI({ apiKey });
    const response = await fetch("https://api.example.test", {
      headers: { Authorization: \`Bearer \${apiKey}\` },
    });
    const credentials = await readFile("/tmp/openai-key", "utf8");
    await writeFile("/tmp/openai-key", credentials);
    const secret = await keychain.getPassword("vigilith", "openai");
  `;
  const violations = scanModelApiBoundarySource(
    source,
    "packages/model-provider/src/example.ts",
  );
  const ruleIds = new Set(violations.map((violation) => violation.ruleId));

  for (const expectedRule of [
    "fetch-api",
    "node-https",
    "process-env",
    "authorization-header",
    "bearer-token",
    "provider-sdk-import",
    "provider-client-construction",
    "provider-sdk-string",
    "filesystem-credential-access",
    "secret-store-or-keychain",
  ]) {
    assert.equal(ruleIds.has(expectedRule), true, expectedRule);
  }
});

test("scanner allows provider-neutral guardrail strings in runtime contracts", () => {
  const source = `
    export interface Guardrail {
      readonly osKeychainRead: false;
      readonly secretStoreConnected: false;
      readonly acceptsBearerMaterial: false;
    }

    const safeSensitiveMetadataFieldNames = new Set([
      "acceptsbearermaterial",
      "authorizationheader",
    ]);

    const providerBoundaryNotes = [
      "OpenAI and Anthropic integrations are future adapter work and must not enter core.",
      "No secret store connection is available.",
    ];

    if (boundary.secretStoreConnected !== false) {
      throw new Error("reject secret store connection");
    }
  `;

  assert.deepEqual(
    scanModelApiBoundarySource(
      source,
      "packages/model-provider/src/guardrails.ts",
    ),
    [],
  );
});

test("scanner allows checked negative evidence and compliance denylist definitions", () => {
  assert.deepEqual(
    scanModelApiBoundarySource(
      `
        const forbiddenAdapterSourcePatterns = [
          {
            name: "process.env",
            pattern: /process\\.env/,
          },
          {
            name: "filesystem operation",
            pattern: /\\b(?:readFile|writeFile|createReadStream|createWriteStream)\\b/,
          },
          {
            name: "provider SDK symbol",
            pattern: /\\b(?:OpenAI|Anthropic|Mistral|Groq)\\b/,
          },
        ] as const;
      `,
      "packages/model-provider/src/index.ts",
    ),
    [],
  );

  assert.deepEqual(
    scanModelApiBoundarySource(
      `
        const badges = ["no API key read", "no process.env", "no network"];
        const summary = "Rows do not read process.env or load SDKs.";
      `,
      "packages/ui/src/agent-kernel-inspector-html.ts",
    ),
    [],
  );
});

test("forbidden rule ids remain stable for boundary diagnostics", () => {
  assert.deepEqual(
    forbiddenModelApiBoundaryRules.map((rule) => rule.id),
    [
      "fetch-api",
      "node-http",
      "node-https",
      "process-env",
      "authorization-header",
      "bearer-token",
      "provider-sdk-import",
      "provider-client-construction",
      "provider-sdk-string",
      "filesystem-credential-access",
      "secret-store-or-keychain",
    ],
  );
});
