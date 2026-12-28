// Run with local Playwright and Chromium; no downloads are performed by this test.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = path.resolve(__dirname, "..");
const messages = require("../assets/home-content");
const examples = require("../assets/home-examples");
const { renderHome } = require("../home-template");

async function main() {
  assert.deepEqual(Object.keys(messages.id).sort(), Object.keys(messages.en).sort());
  for (const dictionary of Object.values(messages)) {
    assert(Object.values(dictionary).every(value => typeof value === "string" && value.trim()));
  }
  assert.equal(fs.readFileSync(path.join(root, "index.html"), "utf8"), renderHome());
  assert.equal(fs.readFileSync(path.join(root, "index.id.html"), "utf8"), renderHome("id"));
  // The full docs build must keep the new homepage, without rewriting the live docs.
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "gearx-home-build-"));
  try {
    for (const name of ["build.js", "home-template.js", "assets", "docs", "content"]) {
      fs.cpSync(path.join(root, name), path.join(temporary, name), { recursive: true });
    }
    execFileSync(process.execPath, [path.join(temporary, "build.js")], { stdio: "pipe" });
    assert.equal(fs.readFileSync(path.join(temporary, "index.html"), "utf8"), renderHome());
  } finally {
    // This path is created by mkdtemp above, within the OS temporary directory.
    fs.rmSync(temporary, { recursive: true, force: true });
  }

  const server = http.createServer((req, res) => {
    const relative = decodeURIComponent(new URL(req.url, "http://localhost").pathname).replace(/^\//, "") || "index.html";
    const filename = path.resolve(root, relative);
    if (!filename.startsWith(root + path.sep) || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) {
      res.writeHead(404); res.end(); return;
    }
    const types = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".png": "image/png" };
    res.setHeader("Content-Type", types[path.extname(filename)] || "text/plain");
    res.end(fs.readFileSync(filename));
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
    const context = await browser.newContext();
    const page = await context.newPage();
    const failures = [];
    page.on("pageerror", error => failures.push(error.message));
    const url = `http://127.0.0.1:${server.address().port}/`;
    await page.goto(url);
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    assert.equal(await page.locator("#site-language").inputValue(), "en");
    assert.equal(await page.locator(".site-header").evaluate(node => getComputedStyle(node).backgroundColor), "rgb(0, 0, 0)");
    for (const language of ["id", "en", "id", "en"]) {
      await page.selectOption("#site-language", language);
      assert.equal(await page.locator("html").getAttribute("lang"), language);
      assert.equal(await page.title(), messages[language].title);
      for (let index = 0; index < examples.length; index++) {
        await page.click(`[data-example="${index}"]`);
        assert.equal(await page.locator("#home-code").textContent(), examples[index].code);
        assert.equal(await page.locator("#home-output").textContent(), examples[index].stdout);
        assert.equal(await page.locator("#home-hex").textContent(), examples[index].hex);
        assert.equal(await page.locator("#example-note").textContent(), messages[language][examples[index].note]);
        assert.equal(await page.locator("button[aria-pressed=true]").count(), 1);
      }
      const mismatches = await page.evaluate(dictionary => {
        const wrong = [];
        document.querySelectorAll("[data-i18n]").forEach(node => {
          const expected = node.dataset.i18n === "intro"
            ? dictionary[node.dataset.i18n].replace(/<[^>]+>/g, "")
            : dictionary[node.dataset.i18n];
          if (node.textContent !== expected) wrong.push(node.dataset.i18n);
        });
        for (const attribute of ["alt", "aria-label", "content"]) {
          document.querySelectorAll(`[data-i18n-${attribute}]`).forEach(node => {
            const key = node.getAttribute(`data-i18n-${attribute}`);
            if (node.getAttribute(attribute) !== dictionary[key]) wrong.push(key);
          });
        }
        return wrong;
      }, messages[language]);
      assert.deepEqual(mismatches, []);
    }
    await page.reload();
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    await page.locator('[data-example="0"]').focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.locator('[data-example="0"]').getAttribute("aria-pressed"), "true");
    for (const language of ["id", "en"]) {
      await page.selectOption("#site-language", language);
      for (const width of [375, 768, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 1000 });
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${language} overflows at ${width}px`);
        const bounds = await page.locator(".language-control").boundingBox();
        assert(Math.abs(width - bounds.x - bounds.width - 24) < 2, "Language control must align with the right navbar padding");
        const nav = await page.locator(".center-nav").boundingBox();
        assert(Math.abs(nav.x + nav.width / 2 - width / 2) < 2, "Navigation must be centered in the viewport");
        if (width > 1320) {
          const brand = await page.locator(".brand-center").boundingBox();
          assert(Math.abs(brand.x + brand.width / 2 - width / 2) < 2, "Brand must stay at the center of the viewport");
          assert(nav.x + nav.width < bounds.x, "Navigation must not overlap the language selector");
        }
      }
    }
    if (process.env.SCREENSHOT_DIR) {
      fs.mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
      await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, "home-en-desktop.png"), fullPage: true });
      await page.selectOption("#site-language", "id");
      await page.setViewportSize({ width: 375, height: 900 });
      await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, "home-id-mobile.png"), fullPage: true });
    }
    const blocked = await browser.newContext();
    await blocked.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get() { throw new Error("Storage unavailable"); } });
    });
    const blockedPage = await blocked.newPage();
    await blockedPage.goto(url);
    assert.equal(await blockedPage.locator("html").getAttribute("lang"), "en");
    await blockedPage.selectOption("#site-language", "en");
    assert.equal(await blockedPage.locator("html").getAttribute("lang"), "en");
    const nojs = await browser.newContext({ javaScriptEnabled: false });
    const nojsPage = await nojs.newPage();
    await nojsPage.goto(url);
    assert.equal(await nojsPage.locator("html").getAttribute("lang"), "en");
    assert.equal(await nojsPage.locator("h1").textContent(), messages.en.heading);
    assert.equal(await nojsPage.locator("[data-i18n=tagline]").textContent(), messages.en.tagline);
    assert.equal(await nojsPage.locator("#home-code").textContent(), examples[0].code);
    assert.equal(await nojsPage.locator(".language-control").isVisible(), false);
    assert.equal(await nojsPage.locator(".code-showcase pre code").count(), examples.length);
    assert.equal(await nojsPage.locator("#home-tabs button").count(), 0);
    await nojsPage.locator('noscript a[href="index.id.html"]').click();
    assert.equal(await nojsPage.locator("html").getAttribute("lang"), "id");
    assert.equal(await nojsPage.locator("[data-i18n=intro]").textContent(), messages.id.intro.replace(/<[^>]+>/g, ""));
    assert.equal(await nojsPage.locator(".code-showcase pre code").count(), examples.length);
    await nojsPage.locator('noscript a[href="index.html"]').click();
    assert.equal(await nojsPage.locator("html").getAttribute("lang"), "en");
    assert.deepEqual(failures, []);
    console.log("PASS: full build, dictionary parity, both languages, all example tabs, persistence, keyboard, 375/768/1440px, blocked storage, and no-JS fallback.");
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
