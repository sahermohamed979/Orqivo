import { defineConfig } from "@playwright/test";

const worker = process.env.CLOUDFLARE_PREVIEW === "1";
const port = worker ? 8787 : 3178;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL || (process.platform === "win32" ? "chrome" : undefined),
    serviceWorkers: "block",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: worker
      ? `pnpm run preview:cloudflare --local --ip 127.0.0.1 --port ${port}`
      : `pnpm exec next start --hostname 127.0.0.1 --port ${port}`,
    url: `${baseURL}/en`,
    timeout: 90_000,
    env: { WRANGLER_SEND_METRICS: "false", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
