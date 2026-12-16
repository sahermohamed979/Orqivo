import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { localApi } from "../../server/scripts/local-api.mjs";
import { readFileSync } from "node:fs";

const app = await localApi({ docs: true });
let browser;
try {
  await app.listen(0, "127.0.0.1");
  const base = await app.getUrl();
  const contract = JSON.parse(readFileSync(new URL("../../server/docs/openapi.json", import.meta.url), "utf8"));
  const live = await (await fetch(base + "/openapi.json")).json();
  assert.deepEqual(live, contract);
  assert.equal(live.info.title, "Synvora API");
  assert.equal(live.paths["/"].get.responses["200"].content["text/plain"].schema.type, "string");
  for (const path of ["/", "/health", "/health/live", "/health/ready", "/api/v1/plans"]) {
    assert.ok(live.paths[path].get.responses["200"]);
  }
  console.log("PASS: served and exported OpenAPI agree on all five routes");
  browser = await chromium.launch({channel: process.env.PLAYWRIGHT_CHANNEL || (process.platform === "win32" ? "chrome" : undefined)});
  for (const [path, selector] of [["/api-docs", ".swagger-ui .opblock"], ["/reference", "body"]]) {
    const page = await browser.newPage({ serviceWorkers: "block" });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message.slice(0, 180)));
    page.on("console", (entry) => {
      if (entry.type() === "error") errors.push(entry.text().slice(0, 180));
    });
    await page.addInitScript(() => {
      window.policyViolations = [];
      document.addEventListener("securitypolicyviolation", (event) => window.policyViolations.push(event.violatedDirective));
    });
    await page.route("**/*", (route) => {
      if (new URL(route.request().url()).origin === base) return route.continue();
      errors.push("unexpected external request");
      return route.abort();
    });
    const response = await page.goto(base + path);
    assert.equal(response.status(), 200);
    assert.match(response.headers()["content-security-policy"], /script-src 'self'/);
    try {
      await page.locator(selector).filter({ hasText: "/api/v1/plans" }).first().waitFor({ state: "visible", timeout: 10000 });
      await page.getByText("Synvora API", {exact:false}).first().waitFor({state:"visible",timeout:5000});
    } catch (error) {
      console.error(errors, (await page.locator("body").innerText()).slice(0,350));
      throw error;
    }
    const violations = await page.evaluate(() => window.policyViolations);
    assert.deepEqual([...errors,...violations], []);
    console.log("PASS: " + path + " rendered Synvora API and plans, no browser errors, CSP violations or external requests");
    await page.close();
  }
} finally {
  await browser?.close();
  await app.close();
}
