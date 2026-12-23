import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { before, test } from "node:test";
import { buildScript, buildSite, root } from "./helpers.mjs";

const read = (p) => readFileSync(join(root, p), "utf8");
let site;
before(async () => {
  // Checked first: building rewrites the catalogue.
  execFileSync(process.execPath, [buildScript, "--check"], { cwd: root, stdio: "pipe" });
  site = await buildSite();
});

test("every relative href and src in docs/index.html resolves in the built site", () => {
  const links = [...read("docs/index.html").matchAll(/(?:src|href)="([^"#?]+)/g)].map((m) => m[1]);
  assert.ok(links.length > 8);
  for (const link of links) {
    if (/^(https?:|mailto:|data:)/.test(link)) continue;
    assert.ok(!link.startsWith("/"), `root-absolute path breaks under /explainers/: ${link}`);
    assert.ok(existsSync(join(site, decodeURI(link))), `broken link: ${link}`);
  }
});

test("the catalogue only points at files that are in the site", () => {
  const data = JSON.parse(read("docs/assets/data/site.json"));
  const paths = [
    ...data.docs.map((d) => d.path),
    ...data.skills.flatMap((s) => [s.path, ...s.references.map((r) => r.path)]),
    ...data.gallery.map((g) => g.href),
    ...data.explainers.flatMap((e) => [e.href && `${e.href}index.html`, e.poster, e.video, e.report]),
  ].filter(Boolean);
  for (const p of paths) assert.ok(existsSync(join(site, p)), `missing from site: ${p}`);
});

test("the viewer bundle exists and private files are not published", () => {
  assert.ok(existsSync(join(site, "assets/js/md-viewer.js")));
  assert.ok(existsSync(join(site, ".nojekyll")));
  for (const p of ["CHECKPOINT.md", "shots", "viewer", "assets/_render"]) assert.ok(!existsSync(join(site, p)), p);
});

test("counters equal the manifest and the skills directory", () => {
  const manifest = JSON.parse(read("explainers.json"));
  const { counters, skills } = JSON.parse(read("docs/assets/data/site.json"));
  const skillDirs = readdirSync(join(root, ".claude/skills")).filter((d) => existsSync(join(root, ".claude/skills", d, "SKILL.md")));
  const sum = (key) => manifest.explainers.reduce((n, e) => n + (e[key]?.length ?? 0), 0);
  assert.equal(counters.explainers, manifest.explainers.length);
  assert.equal(counters.figures, sum("figures"));
  assert.equal(counters.widgets, sum("widgets"));
  assert.equal(counters.skills, skillDirs.length);
  assert.equal(skills.length, skillDirs.length);
});
