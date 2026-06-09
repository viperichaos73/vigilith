#!/usr/bin/env node
import { createServer } from "node:http";
import { access, readFile, stat } from "node:fs/promises";
import { constants } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const previewHost = "127.0.0.1";
export const defaultPreviewPort = 4173;
export const previewFixtures = Object.freeze([
  Object.freeze({
    id: "interactive",
    label: "Local interactive dev UI shell",
    relativePath: "examples/local-interactive-dev-ui-shell/index.html",
    routes: Object.freeze(["/", "/interactive"]),
  }),
  Object.freeze({
    id: "agent-kernel",
    label: "Local agent-kernel inspector",
    relativePath: "examples/local-agent-kernel-inspector/index.html",
    routes: Object.freeze(["/agent-kernel"]),
  }),
  Object.freeze({
    id: "synthetic",
    label: "Local synthetic dev UI",
    relativePath: "examples/local-synthetic-dev-ui/index.html",
    routes: Object.freeze(["/synthetic"]),
  }),
  Object.freeze({
    id: "readiness",
    label: "Local runtime readiness dashboard",
    relativePath: "examples/local-readiness-dashboard/index.html",
    routes: Object.freeze(["/readiness"]),
  }),
]);
export const previewRelativePath = previewFixtures[0].relativePath;
export const servedPreviewPaths = Object.freeze(
  previewFixtures.flatMap((fixture) => fixture.routes),
);

const scriptPath = fileURLToPath(import.meta.url);
const repoRoot = resolve(dirname(scriptPath), "..");

export const safetyBoundaries = Object.freeze([
  "checked-in static HTML fixtures only",
  "binds local-only to 127.0.0.1",
  "no real sensing, sensors, adapters, or action execution",
  "no outbound network calls, persistence, credentials, or tokens",
  "approval in the page remains an in-page intent and never executes",
  "only the fixed preview route allowlist is served",
]);

const responseHeaders = Object.freeze({
  "Content-Type": "text/html; charset=utf-8",
  "Content-Security-Policy":
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none'",
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
});

export function getPreviewFilePath(root = repoRoot) {
  return getPreviewFixtureFilePath(previewFixtures[0], root);
}

export function getPreviewFixtureFilePath(fixture, root = repoRoot) {
  const filePath = resolve(root, fixture.relativePath);
  const relativePath = relative(root, filePath);

  if (
    relativePath.startsWith("..") ||
    relativePath === "" ||
    resolve(root, relativePath) !== filePath
  ) {
    throw new Error("Preview fixture path must stay inside the repository.");
  }

  return filePath;
}

export async function assertPreviewFile(filePath = getPreviewFilePath()) {
  const fileStat = await stat(filePath);

  if (!fileStat.isFile()) {
    throw new Error(`Preview target is not a file: ${filePath}`);
  }

  await access(filePath, constants.R_OK);
}

export async function describePreviewTargets(root = repoRoot) {
  const targets = [];

  for (const fixture of previewFixtures) {
    const filePath = getPreviewFixtureFilePath(fixture, root);
    await assertPreviewFile(filePath);
    targets.push({
      id: fixture.id,
      label: fixture.label,
      routes: fixture.routes,
      relativePath: fixture.relativePath,
      filePath,
      fileUrl: pathToFileURL(filePath).href,
      openInstruction: `Open ${filePath} directly in a browser, or run pnpm dev:preview for a local-only HTTP preview.`,
    });
  }

  return {
    targets,
    safetyBoundaries,
  };
}

export async function describePreviewTarget(root = repoRoot) {
  const description = await describePreviewTargets(root);
  const [target] = description.targets;

  return {
    ...target,
    safetyBoundaries: description.safetyBoundaries,
  };
}

export function getPreviewFixtureByPath(pathname) {
  return (
    previewFixtures.find((fixture) => fixture.routes.includes(pathname)) ?? null
  );
}

export function createPreviewServer({ root = repoRoot } = {}) {
  return createServer(async (request, response) => {
    try {
      const method = request.method ?? "GET";

      if (method !== "GET" && method !== "HEAD") {
        response.writeHead(405, {
          Allow: "GET, HEAD",
          "Content-Type": "text/plain; charset=utf-8",
        });
        response.end("Method not allowed.\n");
        return;
      }

      const requestUrl = new URL(request.url ?? "/", `http://${previewHost}`);
      const fixture = getPreviewFixtureByPath(requestUrl.pathname);

      if (!fixture) {
        response.writeHead(404, {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
        });
        response.end(
          "Not found. This runner only serves the checked-in local preview fixture allowlist at /, /interactive, /agent-kernel, /synthetic, or /readiness.\n",
        );
        return;
      }

      const previewFilePath = getPreviewFixtureFilePath(fixture, root);
      const body = await readFile(previewFilePath);
      response.writeHead(200, {
        ...responseHeaders,
        "Content-Length": String(body.byteLength),
      });

      if (method === "HEAD") {
        response.end();
        return;
      }

      response.end(body);
    } catch (error) {
      response.writeHead(500, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      });
      response.end(
        `Local preview failed before serving the static fixture: ${error instanceof Error ? error.message : String(error)}\n`,
      );
    }
  });
}

export async function startPreviewServer({
  host = previewHost,
  port = defaultPreviewPort,
  root = repoRoot,
} = {}) {
  if (host !== previewHost) {
    throw new Error(`Dev preview must bind local-only to ${previewHost}.`);
  }

  const targets = await describePreviewTargets(root);

  const server = createPreviewServer({ root });

  await new Promise((resolveListen, rejectListen) => {
    const onError = (error) => {
      server.off("listening", onListening);
      rejectListen(error);
    };
    const onListening = () => {
      server.off("error", onError);
      resolveListen();
    };

    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(port, host);
  });

  const address = server.address();
  const actualPort =
    address && typeof address === "object" ? address.port : port;

  return {
    server,
    host,
    port: actualPort,
    url: `http://${host}:${actualPort}/`,
    targets: targets.targets,
    previewFilePath: targets.targets[0].filePath,
    safetyBoundaries,
  };
}

export function parsePreviewArgs(args) {
  const options = {
    mode: "serve",
    port: defaultPreviewPort,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === "--file") {
      options.mode = "file";
      continue;
    }

    if (arg === "--help" || arg === "-h") {
      options.mode = "help";
      continue;
    }

    if (arg === "--port") {
      const value = args[index + 1];
      index += 1;

      if (!value) {
        throw new Error("--port requires a numeric value.");
      }

      options.port = parsePort(value);
      continue;
    }

    if (arg?.startsWith("--port=")) {
      options.port = parsePort(arg.slice("--port=".length));
      continue;
    }

    throw new Error(`Unknown option: ${arg}`);
  }

  return options;
}

function parsePort(value) {
  const port = Number(value);

  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error(`Invalid port: ${value}`);
  }

  return port;
}

function printUsage() {
  console.log(`Usage:
  pnpm dev:preview
  pnpm dev:preview -- --port 4174
  pnpm dev:preview -- --file

Preview target:
${previewFixtures
  .map(
    (fixture) =>
      `  ${fixture.routes.join(", ")} -> ${fixture.relativePath}`,
  )
  .join("\n")}

Safety boundary:
${safetyBoundaries.map((boundary) => `  - ${boundary}`).join("\n")}
`);
}

async function runCli() {
  const options = parsePreviewArgs(process.argv.slice(2));

  if (options.mode === "help") {
    printUsage();
    return;
  }

  if (options.mode === "file") {
    const description = await describePreviewTargets();
    console.log("Vigilith local dev preview fixtures");
    console.log("");
    for (const target of description.targets) {
      console.log(target.label);
      console.log(`Routes: ${target.routes.join(", ")}`);
      console.log(`Checked-in fixture: ${target.relativePath}`);
      console.log(`File: ${target.filePath}`);
      console.log(`File URL: ${target.fileUrl}`);
      console.log(target.openInstruction);
      console.log("");
    }
    console.log("");
    console.log("Safety boundary:");
    for (const boundary of description.safetyBoundaries) {
      console.log(`- ${boundary}`);
    }
    return;
  }

  const preview = await startPreviewServer({ port: options.port });

  console.log("Vigilith local dev preview");
  console.log(`Local-only preview: ${preview.url}`);
  console.log(`Bound host: ${preview.host}`);
  console.log("");
  console.log("Routes:");
  for (const target of preview.targets) {
    console.log(
      `- ${target.routes.map((route) => `http://${preview.host}:${preview.port}${route}`).join(", ")} -> ${target.relativePath}`,
    );
  }
  console.log("");
  console.log("Safety boundary:");
  for (const boundary of preview.safetyBoundaries) {
    console.log(`- ${boundary}`);
  }
  console.log("");
  console.log("Press Ctrl+C to stop.");

  const close = () => {
    preview.server.close(() => {
      process.exit(0);
    });
  };

  process.once("SIGINT", close);
  process.once("SIGTERM", close);
}

if (process.argv[1] && resolve(process.argv[1]) === scriptPath) {
  runCli().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
