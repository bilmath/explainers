// Scratch screenshots for review: node tests/screenshots.mjs  (writes docs/shots/, git-ignored)
import { cp, mkdir } from "node:fs/promises";
import { join } from "node:path";
import puppeteer from "puppeteer-core";
import { buildSite, chromePath, root, serve } from "./helpers.mjs";

const site = await buildSite();
await cp(join(root, "tests/fixtures"), site, { recursive: true });
const server = await serve(site);
const browser = await puppeteer.launch({ executablePath: chromePath(), args: ["--no-sandbox"] });
const out = join(root, "docs/shots");
await mkdir(out, { recursive: true });
for (const [name, width, height] of [["desktop", 1440, 900], ["mobile", 390, 844]]) {
  for (const [kind, query] of [["landing", ""], ["viewer", "?doc=md-fidelity-fixture.md"]]) {
    const page = await browser.newPage();
    await page.setViewport({ width, height });
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await page.goto(server.url + query, { waitUntil: "networkidle0" });
    if (kind === "viewer") {
      await page.waitForSelector("#md-body pre.mermaid svg");
      await (await page.$("#md-viewer")).screenshot({ path: join(out, `${kind}-${name}.png`) });
    } else {
      await page.screenshot({ path: join(out, `${kind}-${name}.png`) });
      // Scroll through once so lazy previews load before the full-page shot.
      for (let y = 0; y < (await page.evaluate(() => document.body.scrollHeight)); y += height) {
        await page.evaluate((top) => scrollTo(0, top), y);
        await new Promise((r) => setTimeout(r, 150));
      }
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: join(out, `${kind}-${name}-full.png`), fullPage: true });
    }
    await page.close();
  }
}
await browser.close();
server.close();
