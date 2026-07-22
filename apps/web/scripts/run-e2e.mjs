import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(webRoot, "../..");
const env = {
  ...process.env,
  ...readEnv(resolve(root, ".env")),
  API_URL: "http://localhost:3333/api",
};
const servers = [];

try {
  servers.push(start(resolve(root, "apps/api/dist/src/main.js"), [], root));
  servers.push(
    start(
      resolve(webRoot, "node_modules/next/dist/bin/next"),
      ["start", webRoot, "-p", "3000"],
      root,
    ),
  );
  await Promise.all([
    waitFor("http://localhost:3333/api/health"),
    waitFor("http://localhost:3000/health"),
  ]);
  process.exitCode = await run(
    resolve(webRoot, "node_modules/@playwright/test/cli.js"),
    ["test", ...process.argv.slice(2)],
    webRoot,
  );
} finally {
  for (const server of servers) server.kill();
}

function start(entry, args, cwd) {
  const child = spawn(process.execPath, [entry, ...args], {
    cwd,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stderr.on("data", (chunk) => process.stderr.write(chunk));
  return child;
}

function run(entry, args, cwd) {
  return new Promise((resolveCode, reject) => {
    const child = spawn(process.execPath, [entry, ...args], {
      cwd,
      env,
      stdio: "inherit",
    });
    child.once("error", reject);
    child.once("exit", (code) => resolveCode(code ?? 1));
  });
}

async function waitFor(url) {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise((resolveWait) => setTimeout(resolveWait, 500));
  }
  throw new Error(`Servidor não ficou pronto: ${url}`);
}

function readEnv(path) {
  return Object.fromEntries(
    readFileSync(path, "utf8")
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const separator = line.indexOf("=");
        return [
          line.slice(0, separator),
          line.slice(separator + 1).replace(/^['"]|['"]$/g, ""),
        ];
      }),
  );
}
