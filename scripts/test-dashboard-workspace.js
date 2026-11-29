"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require("playwright");
const root = path.resolve(__dirname, "..");
const files = ["design", "studio", "writer", "photolab", "codebridge"].map((kind, index) => ({
  id: "project-" + index,
  kind,
  name: [
    "Brand website",
    "Spring campaign",
    "Field notes",
    "Portrait study",
    "Interactive experiment",
  ][index],
  updated_at: new Date(Date.now() - index * 86400000).toISOString(),
}));
const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "*");
  if (req.method === "OPTIONS") {
    res.end();
    return;
  }
  const url = new URL(req.url, "http://localhost");
  const file = path.resolve(root, "." + url.pathname);
  if (file.startsWith(root + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    res.setHeader(
      "content-type",
      {
        ".html": "text/html",
        ".css": "text/css",
        ".js": "application/javascript",
        ".svg": "image/svg+xml",
        ".webp": "image/webp",
      }[path.extname(file)] || "application/octet-stream",
    );
    res.end(fs.readFileSync(file));
    return;
  }
  res.setHeader("content-type", "application/json");
  res.end(
    JSON.stringify({
      user: { id: "test", name: "Alex Morgan", email: "alex@example.com", plan: "free" },
      files: [...files].reverse(),
      items: [],
      assets: [],
      kits: [],
      notifications: [],
      teams: [],
    }),
  );
});
(async () => {
  let browser;
  try {
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const origin = "http://127.0.0.1:" + server.address().port;
    browser = await chromium.launch({
      headless: true,
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
        (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : chromium.executablePath()),
      args: ["--no-sandbox"],
    });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem("more_api_token", "dashboard-test"));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.hostname === "localhost" && url.port === "3001")
        return route.continue({ url: origin + url.pathname + url.search });
      if (url.origin === origin || ["data:", "blob:"].includes(url.protocol))
        return route.continue();
      return route.abort();
    });
    await page.goto(origin + "/dashboard.html#design");
    await page.locator("#files-grid .file-card").first().waitFor();
    assert.equal(
      await page.locator("#files-grid .file-card").count(),
      4,
      "home shows only the latest four files",
    );
    assert.equal(await page.locator(".topbar .tool-tab").count(), 0);
    assert.equal(
      await page
        .locator("#files-grid .file-card")
        .filter({ hasText: "Interactive experiment" })
        .count(),
      0,
      "oldest file is excluded",
    );
    await page.route("**/files/project-0", route => route.fulfill({
      json: { file: { ...files[0], data: { pages: [] } } },
    }));
    await page.route("**/files", route => route.request().method() === "POST"
      ? route.fulfill({ status: 403, json: { error: "File limit reached" } })
      : route.fallback());
    await page.locator("#files-grid .file-card").filter({ hasText: "Brand website" })
      .locator(".file-menu-btn").click();
    await page.locator("#ctx").getByRole("button", { name: "Duplicate" }).click();
    await page.locator("#toast").filter({ hasText: "File limit reached" }).waitFor();
    assert.equal(await page.locator("#files-grid .file-card").count(), 4);
    await page.locator("#workspace-view-more").click();
    assert.equal(
      await page.locator("#files-grid .file-card").count(),
      5,
      "View more shows every file",
    );
    assert.equal(await page.locator("#workspace-view-more").isVisible(), false);
    await page.locator(".sb-item").filter({ hasText: "Home" }).click();
    assert.equal(await page.locator(".workspace-template-card").count(), 3);
    for (const image of await page.locator(".workspace-template-card img").all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate((node) => node.decode());
      assert(await image.evaluate((node) => node.naturalWidth > 0), "new template artwork loads");
    }
    await page.locator("#workspace-title").scrollIntoViewIfNeeded();
    await page.getByRole("searchbox", { name: "Search all your work" }).fill("Field notes");
    assert.equal(await page.locator("#files-grid .file-card").count(), 1);
    await page.getByRole("searchbox", { name: "Search all your work" }).fill("");
    await page.route("**/writer.html*", (route) =>
      route.fulfill({ contentType: "text/html", body: "<h1>Writer project</h1>" }),
    );
    await page.locator("#files-grid .file-card").filter({ hasText: "Field notes" }).dblclick();
    await page.waitForURL("**/writer.html*");
    await page.goBack();
    await page.locator("#files-grid .file-card").first().waitFor();
    await page.locator("[data-workspace-create]").first().click();
    assert(await page.locator("#workspace-create-dialog").isVisible());
    await page.locator("#workspace-create-options [data-create-kind=design]").click();
    await page.locator("#workspace-create-blank").click();
    assert(await page.locator("#modal-bg").evaluate((el) => el.classList.contains("open")));
    await page.keyboard.press("Escape");
    await page.locator(".workspace-apps summary").click();
    await page.locator(".tool-tab").filter({ hasText: "Writer" }).click();
    assert(await page.locator("#sidebar").isVisible());
    await page.locator(".sb-item").filter({ hasText: "Home" }).click();
    assert(await page.locator("#view-design").isVisible());
    assert.equal(await page.locator("#files-grid .file-card").count(), 4);
    await page.locator(".workspace-apps summary").click();
    const output = process.env.DASHBOARD_SCREENSHOTS;
    for (const width of [1440, 1024, 390]) {
      await page.setViewportSize({ width, height: 1100 });
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        "no horizontal overflow at " + width,
      );
      if (output) {
        fs.mkdirSync(output, { recursive: true });
        await page.screenshot({ path: path.join(output, "dashboard-" + width + ".png") });
      }
    }
    await page.locator("#workspace-nav-toggle").click();
    assert(
      await page.locator("#sidebar").isVisible(),
      "mobile workspace navigation remains accessible",
    );
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#sidebar").isVisible(), false);
    assert.deepEqual(errors, []);
    console.log(
      "Dashboard: unified files/search, create chooser, app navigation, returning home and responsive layouts passed.",
    );
  } finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
