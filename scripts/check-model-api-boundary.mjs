#!/usr/bin/env node

import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const defaultRepoRoot = resolve(scriptDir, "..");
const sourceExtensions = new Set([".cjs", ".js", ".mjs", ".ts", ".tsx"]);
const packageManifestFile = "package.json";

export const scanTargetDescriptions = Object.freeze([
  "packages/*/src runtime source",
  "packages/*/package.json provider-neutral manifests",
  "adapters/model-api/src runtime source",
  "adapters/model-api/package.json manifest",
]);

export const forbiddenModelApiBoundaryRules = Object.freeze([
  {
    id: "fetch-api",
    label: "fetch API capability",
    pattern: /\bfetch\s*(?:<[^>\n]+>\s*)?\(/g,
  },
  {
    id: "node-http",
    label: "node:http transport capability",
    pattern: /\bnode:http\b/g,
  },
  {
    id: "node-https",
    label: "node:https transport capability",
    pattern: /\bnode:https\b/g,
  },
  {
    id: "process-env",
    label: "ambient environment credential access",
    pattern: /\bprocess\.env\b/g,
    allow: isAllowedProcessEnvGuardrailReference,
  },
  {
    id: "authorization-header",
    label: "Authorization header construction",
    pattern: /\bAuthorization\b|\bauthorization(?:Header)?\b|\bauthorization\s*:/gi,
    allow: isAllowedAuthorizationGuardrailReference,
  },
  {
    id: "bearer-token",
    label: "Bearer token construction",
    pattern: /\bBearer\s+(?:\$\{|[A-Za-z0-9._-]+|["'`])/gi,
    allow: isAllowedBearerGuardrailReference,
  },
  {
    id: "provider-sdk-import",
    label: "provider SDK package import",
    pattern:
      /(?:from\s+|import\s*\(|require\s*\()\s*["'](?:openai|@anthropic-ai\/sdk|@google\/generative-ai|@mistralai\/mistralai|cohere-ai|groq-sdk|@deepseek\/sdk)["']/gi,
  },
  {
    id: "provider-client-construction",
    label: "provider SDK/client construction",
    pattern:
      /\bnew\s+(?:OpenAI|Anthropic|GoogleGenerativeAI|Gemini[A-Za-z0-9_]*|Mistral[A-Za-z0-9_]*|Cohere[A-Za-z0-9_]*|Groq[A-Za-z0-9_]*|Deep[Ss]eek[A-Za-z0-9_]*)\s*\(/g,
  },
  {
    id: "provider-sdk-string",
    label: "provider SDK string",
    pattern:
      /\b(?:openai|anthropic|gemini|mistral|cohere|groq|deepseek)\b/gi,
    allow: isAllowedProviderSdkGuardrailReference,
  },
  {
    id: "filesystem-credential-access",
    label: "readFile/writeFile credential file access",
    pattern:
      /\b(?:readFile|writeFile|readFileSync|writeFileSync|createReadStream|createWriteStream)\b/g,
    allow: isAllowedFilesystemGuardrailReference,
  },
  {
    id: "secret-store-or-keychain",
    label: "secret store/keychain access hint",
    pattern:
      /\b(?:keytar|keychain|osKeychain[A-Za-z0-9_]*|secretStore[A-Za-z0-9_]*|SecretStore[A-Za-z0-9_]*|secret\s+store|credential\s+store|1password|onepassword|vault)\b/gi,
    allow: isAllowedGuardrailReference,
  },
]);

export async function checkModelApiBoundary(options = {}) {
  const repoRoot = resolve(options.repoRoot ?? defaultRepoRoot);
  const files = await discoverBoundaryFiles(repoRoot);
  const violations = [];

  for (const filePath of files) {
    const source = await readFile(filePath, "utf8");
    violations.push(
      ...scanModelApiBoundarySource(source, relative(repoRoot, filePath)),
    );
  }

  return {
    repoRoot,
    files,
    fileCount: files.length,
    violations,
  };
}

export async function discoverBoundaryFiles(repoRoot = defaultRepoRoot) {
  const resolvedRoot = resolve(repoRoot);
  const packageFiles = await discoverPackageBoundaryFiles(
    join(resolvedRoot, "packages"),
  );
  const adapterFiles = await discoverSingleBoundaryFiles(
    join(resolvedRoot, "adapters", "model-api"),
  );

  return [...packageFiles, ...adapterFiles].sort();
}

export function scanModelApiBoundarySource(source, filePath) {
  const lines = splitLines(source);
  const violations = [];

  for (const rule of forbiddenModelApiBoundaryRules) {
    for (const match of source.matchAll(cloneGlobalPattern(rule.pattern))) {
      const index = match.index ?? 0;
      const location = locateSourceIndex(lines, index);
      const lineText = lines[location.line - 1]?.text ?? "";
      const value = match[0];

      if (rule.allow?.({ filePath, lineText, value, rule })) {
        continue;
      }

      violations.push({
        ruleId: rule.id,
        label: rule.label,
        filePath,
        line: location.line,
        column: location.column,
        match: value,
        snippet: lineText.trim(),
      });
    }
  }

  return violations;
}

export function formatBoundaryViolation(violation) {
  return [
    `${violation.filePath}:${violation.line}:${violation.column}`,
    `${violation.ruleId} (${violation.label})`,
    JSON.stringify(violation.match),
    violation.snippet,
  ].join(" - ");
}

async function discoverPackageBoundaryFiles(packagesRoot) {
  let entries;

  try {
    entries = await readdir(packagesRoot, { withFileTypes: true });
  } catch (error) {
    if (error?.code === "ENOENT") {
      return [];
    }

    throw error;
  }

  const files = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    files.push(
      ...(await discoverSingleBoundaryFiles(join(packagesRoot, entry.name))),
    );
  }

  return files;
}

async function discoverSingleBoundaryFiles(packageRoot) {
  const files = [];
  const manifestPath = join(packageRoot, packageManifestFile);

  if (await fileExists(manifestPath)) {
    files.push(manifestPath);
  }

  const sourceRoot = join(packageRoot, "src");
  if (await fileExists(sourceRoot)) {
    files.push(...(await walkSourceFiles(sourceRoot)));
  }

  return files.filter((filePath) => !isAllowedNonRuntimeFile(filePath));
}

async function walkSourceFiles(root) {
  const files = [];
  let entries;

  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch (error) {
    if (error?.code === "ENOENT") {
      return [];
    }

    throw error;
  }

  for (const entry of entries) {
    const filePath = join(root, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await walkSourceFiles(filePath)));
      continue;
    }

    if (entry.isFile() && isSourceFile(filePath)) {
      files.push(filePath);
    }
  }

  return files;
}

async function fileExists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch (error) {
    if (error?.code === "ENOENT") {
      return false;
    }

    throw error;
  }
}

function isSourceFile(filePath) {
  return sourceExtensions.has(getExtension(filePath));
}

function isAllowedNonRuntimeFile(filePath) {
  return (
    /(?:^|[/.])test\.[cm]?[jt]sx?$/.test(filePath) ||
    /(?:^|[/.])spec\.[cm]?[jt]sx?$/.test(filePath) ||
    /(?:^|[/.])test\.[cm]?js$/.test(filePath) ||
    /\.test\.[cm]?[jt]sx?$/.test(filePath) ||
    /\.spec\.[cm]?[jt]sx?$/.test(filePath)
  );
}

function getExtension(filePath) {
  const name = filePath.toLowerCase();
  const index = name.lastIndexOf(".");

  return index === -1 ? "" : name.slice(index);
}

function splitLines(source) {
  const lines = [];
  let start = 0;
  let line = 1;

  for (let index = 0; index <= source.length; index += 1) {
    if (index !== source.length && source[index] !== "\n") {
      continue;
    }

    lines.push({
      line,
      start,
      text: source.slice(start, index),
    });
    line += 1;
    start = index + 1;
  }

  return lines;
}

function locateSourceIndex(lines, index) {
  let low = 0;
  let high = lines.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const current = lines[mid];
    const next = lines[mid + 1];

    if (current === undefined) {
      break;
    }

    if (index < current.start) {
      high = mid - 1;
      continue;
    }

    if (next !== undefined && index >= next.start) {
      low = mid + 1;
      continue;
    }

    return {
      line: current.line,
      column: index - current.start + 1,
    };
  }

  return { line: 1, column: 1 };
}

function cloneGlobalPattern(pattern) {
  const flags = pattern.flags.includes("g")
    ? pattern.flags
    : `${pattern.flags}g`;

  return new RegExp(pattern.source, flags);
}

function isAllowedGuardrailReference({ lineText }) {
  const line = lineText.trim();

  return (
    /\b(?:osKeychainRead|secretStoreConnected|secretStored|secret store)\b/i.test(
      line,
    ) &&
    /\b(?:false|readonly|no_|no\b|reject|blocked|forbidden|disabled|unavailable|undefined)\b|!==\s*false|["'](?:osKeychainRead|secretStoreConnected|secretStored)["']/i.test(
      line,
    )
  );
}

function isAllowedAuthorizationGuardrailReference({ lineText }) {
  const line = lineText.trim();

  return (
    /["']authorization(?:header)?["']/i.test(line) ||
    /\bauthorization outcomes\b/i.test(line) ||
    /forbidden|blocked|reject|redact|guardrail|allowlist/i.test(line)
  );
}

function isAllowedProviderSdkGuardrailReference({ filePath, lineText }) {
  const line = lineText.trim();

  return (
    /forbidden|blocked|reject|redact|guardrail|allowlist|denylist|no[-_ ]|must not|out of core|future adapter/i.test(
      line,
    ) ||
    isModelProviderForbiddenPatternLine(filePath, line) ||
    /\bprovider(?:Sdk|SDK)?(?:Strings|Names|Allowlist|Denylist|Patterns)\b/.test(
      line,
    )
  );
}

function isAllowedProcessEnvGuardrailReference({ filePath, lineText }) {
  const line = lineText.trim();

  return (
    isModelProviderForbiddenPatternLine(filePath, line) ||
    /\bno process\.env\b/i.test(line) ||
    /\b(?:do not|does not|never|without)\b.*\bread process\.env\b/i.test(line)
  );
}

function isAllowedFilesystemGuardrailReference({ filePath, lineText }) {
  const line = lineText.trim();

  return isModelProviderForbiddenPatternLine(filePath, line);
}

function isAllowedBearerGuardrailReference({ lineText }) {
  const line = lineText.trim();

  return (
    /\b(?:acceptsBearerMaterial|bearerMaterialIncluded|bearermaterialincluded|acceptsbearermaterial|no-bearer-material|bearer material)\b/i.test(
      line,
    ) &&
    /\b(?:false|readonly|no[-_ ]|reject|blocked|forbidden|must not)\b|!==\s*false/.test(
      line,
    )
  );
}

function isModelProviderForbiddenPatternLine(filePath, line) {
  return (
    filePath === "packages/model-provider/src/index.ts" &&
    (/\bname:\s*["'][^"']+["'],?/.test(line) ||
      /\bpattern:\s*\/.*\/[a-z]*,?$/.test(line) ||
      /^\s*\/.*\/[a-z]*,?$/.test(line))
  );
}

async function runCli() {
  const result = await checkModelApiBoundary();

  if (result.violations.length > 0) {
    console.error("Model API boundary scan failed.");
    console.error(
      `Scanned ${result.fileCount} files across ${scanTargetDescriptions.join(", ")}.`,
    );

    for (const violation of result.violations) {
      console.error(`- ${formatBoundaryViolation(violation)}`);
    }

    process.exitCode = 1;
    return;
  }

  console.log(
    `Model API boundary scan passed: ${result.fileCount} files checked.`,
  );
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? "")).href) {
  await runCli();
}
