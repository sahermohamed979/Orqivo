import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const marker = "synvora-" + randomUUID();
const env = {
  ...process.env, NEXT_TELEMETRY_DISABLED: "1",
  INTERNAL_API_URL: "https://" + marker + ".invalid",
  DATABASE_URL: "postgresql://fixture:" + marker + "@localhost/example",
  BETTER_AUTH_SECRET: marker, INTERNAL_SERVICE_TOKEN: marker, API_KEY: marker,
};
function build(cwd) {
  const result = spawnSync(process.execPath, [next, "build"], {
    cwd, env, encoding: "utf8", timeout: 120000, maxBuffer: 2 ** 22,
  });
  if (result.error) throw result.error;
  return { status: result.status, log: (result.stderr + result.stdout).replaceAll(marker, "[canary]") };
}

// Build an isolated, deliberately invalid consumer of the actual module.
// Playwright clears the generated fixture with its other test output.
const work = path.join(root, "test-results");
mkdirSync(work, { recursive: true });
const fixture = mkdtempSync(path.join(work, "env-boundary-"));
mkdirSync(path.join(fixture, "app"));
writeFileSync(path.join(fixture, "package.json"), '{"private":true,"type":"module"}');
writeFileSync(path.join(fixture, "next.config.mjs"), "export default {turbopack:{root:" + JSON.stringify(path.resolve(root, "..")) + "}};");
writeFileSync(path.join(fixture, "app/layout.jsx"), 'export default function Layout({ children }) {return <html><body>{children}</body></html>}');
writeFileSync(path.join(fixture, "app/page.jsx"), `"use client";
import { getServerEnv } from "../../../src/shared/lib/config/server-env";
export default function Page() {return <main>{getServerEnv().INTERNAL_API_URL}</main>}`);
const invalid = build(fixture);
if (!invalid.status || !/server-only/i.test(invalid.log) || !/client component|use client/i.test(invalid.log)) {
  throw new Error("Expected a server-only import error. " + invalid.log.slice(-1800));
}
console.log("PASS: Next rejected a Client Component importing the real server environment.");
const valid = build(root);
if (valid.status !== 0) throw new Error(valid.log.slice(-1800));
let assets = 0;
let documents = 0;
for (const folder of [".next/static", ".next/server/app"]) {
  const dir = path.join(root, folder);
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (folder === ".next/static") assets++;
    else if (/\.(html|rsc|body|txt)$/.test(entry.name)) documents++;
    else continue;
    const bytes = readFileSync(path.join(entry.parentPath, entry.name));
    if (bytes.includes(marker)) throw new Error("Canary in public output " + entry.name);
  }
}
if (!assets || !documents) throw new Error("No public output to inspect");
console.log(`PASS: no secret canary in ${assets} browser files or ${documents} public HTML/RSC files.`);
