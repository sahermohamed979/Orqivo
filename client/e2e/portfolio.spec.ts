import { expect, test } from "@playwright/test";
import ar from "../src/messages/ar.json";
import en from "../src/messages/en.json";

for (const { locale, dir, messages, width, other } of [
  { locale: "ar", dir: "rtl", messages: ar, width: 360, other: "en" },
  { locale: "en", dir: "ltr", messages: en, width: 1280, other: "ar" },
]) {
  test(`${locale} portfolio and demo run without a backend`, async ({ page, baseURL }, testInfo) => {
    const unexpected: string[] = [];
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 800 });
    await page.routeWebSocket(/.*/, (socket) => {
      unexpected.push("WebSocket");
      return socket.close();
    });
    await page.route("**/*", (route) => {
      const req = route.request();
      const { origin, pathname } = new URL(req.url());
      const isPublic = /^\/(ar|en)(\/demo)?\/?$/.test(pathname)
        || pathname.startsWith("/_next/static/") || pathname === "/favicon.ico";
      if (origin === baseURL && isPublic && req.method() === "GET") return route.continue();
      unexpected.push(`${req.method()} ${pathname}`);
      return route.abort();
    });

    const response = await page.goto(`/${locale}`);
    expect(response?.status()).toBe(200);
    expect(response?.headers()["cache-control"] ?? "").not.toContain("immutable");
    await expect(page).toHaveTitle("Synvora");
    await expect(page.locator("html")).toHaveAttribute("dir", dir);
    await expect(page.getByRole("heading", { name: messages.heroHeading })).toBeVisible();
    await expect(page).toHaveTitle(messages.appTitle);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", messages.appDescription);
    const stylesheet = await page.locator('link[rel="stylesheet"][href^="/_next/static/"]').first().getAttribute("href");
    expect(stylesheet).toBeTruthy();
    const asset = await page.request.get(stylesheet!);
    expect(asset.status()).toBe(200);
    expect(asset.headers()["cache-control"]).toContain("immutable");
    await expect(page.getByText(messages.simulation)).toBeVisible();
    await expect(page.getByText(messages.checkApi)).toHaveCount(0);
    await page.getByRole("link", { name: messages.tryDemo }).press("Enter");
    await expect(page).toHaveURL(`/${locale}/demo`);
    await expect(page.getByText(messages.simulation)).toBeVisible();
    const demo = messages.demo;
    const replies = page.getByRole("listitem");
    await expect(replies).toHaveCount(0);
    for (const [action, response] of [
      [demo.start, demo.draft],
      [demo.verify, demo.review],
      [demo.correct, demo.revision],
    ]) {
      await page.getByRole("button", { name: action }).click();
      await expect(replies.last()).toContainText(response);
    }
    await expect(replies).toHaveCount(3);
    await expect(page.getByRole("status")).toContainText(demo.usage.replace("{used}", "3"));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: testInfo.outputPath("demo.png"), fullPage: true });
    await page.getByRole("button", { name: demo.reset }).click();
    await expect(replies).toHaveCount(0);
    await page.getByRole("button", { name: messages.switchLanguage }).click();
    await expect(page).toHaveURL(`/${other}/demo`);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", other);
    expect(errors).toEqual([]);
    expect(unexpected).toEqual([]);
  });
}

test("private route prefixes reject indexing and shared caching without redirects", async ({ request }) => {
  for (const path of ["/ar/owner", "/en/app", "/ar/auth", "/api/v1/probe", "/socket.io/", "/socket.io", "/mcp", "/mcp/tools"]) {
    const headers = (await request.get(path, { maxRedirects: 0 })).headers();
    expect(headers.location, path).toBeUndefined();
    expect(headers["cache-control"], path).toContain("no-store");
    expect(headers["x-robots-tag"], path).toContain("noindex");
  }
});
