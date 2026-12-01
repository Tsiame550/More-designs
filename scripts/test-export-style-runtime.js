"use strict";
const assert = require("node:assert/strict"),
  fs = require("fs"),
  path = require("path"),
  http = require("http"),
  { chromium } = require("playwright");
const { prepare } = require("../js/clean-export"),
  runtime = require("../js/export-style-runtime"),
  motion = require("../js/motion-compile");
const root = path.resolve(__dirname, ".."),
  bytes = (value) => new TextEncoder().encode(value);
const source = `<!doctype html><html><head><style data-more-style-runtime>:root{--more-export-runtime:1}</style><style>
*{box-sizing:border-box}body{font:16px Arial;margin:24px}.box{display:flex;background:#eee}.sv-message-msg{display:none}#priority{color:purple!important}@keyframes entrance{from{opacity:.2}to{opacity:1}}
</style></head><body><div id="priority" style="color:red!important;--sample:42">Priority</div><div id="restore" class="box" style="display:none;transform:translateX(12px)">Restore</div><button class="sv-show-show" id="show">Show message</button><button class="sv-hide-hide" id="hide">Hide message</button><div id="message" class="sv-message-msg">Validation message</div><div id="motion" data-sv-motion-trigger="load" style="animation:entrance .05s linear">Entrance</div><script data-more-style-runtime>${runtime.source()}</script><script src="/js/form-runtime.js"></script><script>
moreFormRuntime.init({elementById:{show:{id:'show',label:'Show'},hide:{id:'hide',label:'Hide'},msg:{id:'msg',label:'Message'}},protoLinks:[{sourceId:'show',action:'show_validation',validationTargetId:'msg',trigger:'click'},{sourceId:'hide',action:'hide_validation',validationTargetId:'msg',trigger:'click'}]});
${motion.runtimeScript()}
</script></body></html>`;
(async () => {
  let browser, server;
  try {
    const files = await prepare({
      "index.html": bytes(source),
      "js/form-runtime.js": bytes(
        fs.readFileSync(path.join(root, "js/form-runtime.js"), "utf8"),
      ),
    });
    server = http.createServer((req, res) => {
      const pathname =
        new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
      if (!files[pathname]) {
        res.statusCode = 404;
        res.end();
        return;
      }
      res.setHeader(
        "content-type",
        pathname.endsWith(".css")
          ? "text/css"
          : pathname.endsWith(".js")
            ? "application/javascript"
            : "text/html",
      );
      res.end(Buffer.from(files[pathname]));
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    browser = await chromium.launch({
      headless: true,
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
        (fs.existsSync("/usr/bin/chromium")
          ? "/usr/bin/chromium"
          : chromium.executablePath()),
      args: ["--no-sandbox"],
    });
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("http://127.0.0.1:" + server.address().port);
    await page.waitForFunction(() =>
      document.querySelector("#motion").classList.contains("sv-motion-settled"),
    );
    assert.equal(await page.locator("[style],style").count(), 0);
    assert.equal(
      await page
        .locator("#motion")
        .evaluate((el) => getComputedStyle(el).animationName),
      "none",
    );
    const initial = await page.evaluate(() => {
      const el = document.querySelector("#priority"),
        style = MoreExportStyles.forElement(el);
      return {
        color: getComputedStyle(el).color,
        priority: style.getPropertyPriority("color"),
        custom: style.getPropertyValue("--sample"),
      };
    });
    assert.equal(initial.color, "rgb(255, 0, 0)");
    assert.equal(initial.priority, "important");
    assert.equal(initial.custom, "42");
    await page.evaluate(() =>
      MoreExportStyles.forElement(
        document.querySelector("#priority"),
      ).removeProperty("color"),
    );
    assert.equal(
      await page
        .locator("#priority")
        .evaluate((el) => getComputedStyle(el).color),
      "rgb(128, 0, 128)",
    );
    assert.equal(await page.locator("#restore").isVisible(), false);
    await page.evaluate(() => {
      const rule = MoreExportStyles.forElement(
        document.querySelector("#restore"),
      );
      rule.display = "";
      rule.transform = "";
    });
    assert.equal(
      await page
        .locator("#restore")
        .evaluate((el) => getComputedStyle(el).display),
      "flex",
    );
    assert.equal(
      await page
        .locator("#restore")
        .evaluate((el) => getComputedStyle(el).transform),
      "none",
    );
    await page.locator("#show").click();
    assert.equal(
      await page
        .locator("#message")
        .evaluate((el) => getComputedStyle(el).display),
      "flex",
    );
    await page.locator("#hide").click();
    assert.equal(await page.locator("#message").isVisible(), false);
    const counts = await page.evaluate(() => {
      const sheet = document.querySelector(
          "link[data-more-style-runtime]",
        ).sheet,
        before = sheet.cssRules.length;
      for (let i = 0; i < 100; i++) {
        const el = document.createElement("span");
        document.body.append(el);
        const rule = MoreExportStyles.forElement(el);
        rule.width = "10px";
        MoreExportStyles.release(el);
        el.remove();
      }
      return {
        before,
        after: sheet.cssRules.length,
        max: Math.max(
          ...Array.from(
            sheet.cssRules,
            (rule) => (rule.selectorText.match(/#/g) || []).length,
          ),
        ),
      };
    });
    assert.equal(counts.before, counts.after);
    assert(counts.max < 10, "specificity cannot grow with each target");
    assert.equal(await page.locator("[style],style").count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      "HTML stylesheet runtime: initial declarations/important/custom properties, clear-to-original CSS, validation toggles, motion settling, transient rule cleanup and zero inline DOM styling passed.",
    );
  } finally {
    await browser?.close();
    if (server) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
