// Headless smoke test: the landing page works, and the viewer renders Markdown as GitHub does.
import assert from "node:assert/strict";
import { cp } from "node:fs/promises";
import { join } from "node:path";
import { after, before, test } from "node:test";
import puppeteer from "puppeteer-core";
import { buildSite, chromePath, root, serve } from "./helpers.mjs";

let server, browser;
before(async () => {
  const site = await buildSite();
  await cp(join(root, "tests/fixtures"), site, { recursive: true });
  server = await serve(site);
  browser = await puppeteer.launch({ executablePath: chromePath(), args: ["--no-sandbox"] });
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function open(query = "") {
  const page = await browser.newPage();
  const log = { errors: [], dialogs: 0, external: [] };
  page.on("pageerror", (e) => log.errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && log.errors.push(`${m.text()} ${m.location().url ?? ""}`));
  page.on("dialog", (d) => (log.dialogs++, d.dismiss()));
  page.on("request", (r) => /^https?:/.test(r.url()) && !r.url().startsWith(server.url) && log.external.push(r.url()));
  await page.goto(server.url + query, { waitUntil: "networkidle0" });
  await page.waitForSelector("html[data-ready]");
  return { page, log };
}

test("landing page: no errors, no external requests, no horizontal scroll, skill search works", async () => {
  const { page, log } = await open();
  for (const width of [1440, 390]) {
    await page.setViewport({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, `scroll at ${width}`);
  }
  const total = await page.$$eval("#skill-list > li", (l) => l.length);
  assert.ok(total > 0);
  await page.type("#skill-search", "zzzz-no-match");
  assert.equal(await page.$$eval("#skill-list > li:not([hidden])", (l) => l.length), 0);
  assert.deepEqual(log.errors, []);
  assert.deepEqual(log.external, []);
  await page.close();
});

test("fixture renders every element and nothing hostile survives", async () => {
  const { page, log } = await open("?doc=md-fidelity-fixture.md");
  await page.waitForSelector("#md-body pre.mermaid svg");
  const count = (sel) => page.$$eval(`#md-body ${sel}`, (l) => l.length);
  for (const sel of ["table.front-matter tr", "del", "kbd", "sub", ".markdown-alert-warning svg", "section[data-footnotes] li", "code.language-python span.hljs-keyword", "pre.mermaid svg", ".katex-display", "math", "details summary", "button.md-copy-code"]) {
    assert.ok((await count(sel)) >= 1, sel);
  }
  assert.ok((await count("th[align], th[style]")) >= 3);
  assert.equal(await count("input[type=checkbox][disabled]"), 2);
  assert.equal(await count("script, [onerror], a[href^='javascript']"), 0);
  assert.equal(await page.evaluate(() => window.PWNED), undefined);
  assert.equal(log.dialogs, 0);

  const hrefs = await page.$$eval("#md-body a", (l) => Object.fromEntries(l.map((a) => [a.textContent, a.getAttribute("href")])));
  assert.equal(hrefs.Guide, "?doc=guide%2Fintro.md#step-two");
  assert.match(hrefs.source, /github\.com\/.+\/blob\/main\/src\/main\.rs$/);
  assert.match(await page.$eval("#md-raw", (a) => a.href), /^https:\/\/raw\.githubusercontent\.com\/.+\/main\/docs\/md-fidelity-fixture\.md$/);
  assert.equal(await page.$eval("#md-download", (a) => a.getAttribute("download")), "md-fidelity-fixture.md");

  await page.click("#md-body a[href='?doc=guide%2Fintro.md#step-two']");
  await page.waitForSelector("#md-body #step-two");
  await page.goBack();
  await page.waitForSelector("#md-body table.front-matter");
  // The fixture's deliberate broken image is the only tolerated console error.
  assert.deepEqual(log.errors.filter((e) => !/\/explainers\/x\b/.test(e)), []);
  assert.deepEqual(log.external, []);
  await page.close();
});

test("path traversal leaves the viewer hidden", async () => {
  const { page } = await open("?doc=../../etc/passwd.md");
  assert.equal(await page.$eval("#md-viewer", (e) => e.hidden), true);
  await page.close();
});

test("every listed document opens, with repository-correct raw links", async () => {
  const { page, log } = await open();
  const docs = await page.evaluate(async () => (await (await fetch("assets/data/site.json")).json()).docs);
  for (const d of docs) {
    await page.evaluate((path) => document.querySelector(`#doc-groups a[data-md="${CSS.escape(path)}"]`).click(), d.path);
    await page.waitForFunction((source) => document.getElementById("md-title").textContent === source && !document.getElementById("md-viewer").hasAttribute("aria-busy"), {}, d.source);
    assert.equal(await page.$$eval("#md-body .md-error", (l) => l.length), 0, d.source);
    assert.ok((await page.$eval("#md-raw", (a) => a.href)).endsWith(`/main/${encodeURI(d.source)}`), d.source);
  }
  assert.deepEqual(log.errors, []);
  await page.close();
});
