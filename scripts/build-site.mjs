#!/usr/bin/env node
// Generate docs/assets/data/site.json and assemble the publishable site.
//   node scripts/build-site.mjs              write the catalogue and build _site/
//   node scripts/build-site.mjs --out <dir>  build somewhere else (used by the tests)
//   node scripts/build-site.mjs --check      exit 1 if the committed catalogue is stale
// Zero dependencies. Everything shown on the landing page derives from explainers.json,
// .claude/skills/ and the files present.
import { existsSync } from "node:fs";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BRANCH = "main";
const DATA = "docs/assets/data/site.json";
const EXPLAINER_PARTS = ["index.html", "assets", "model", "figures/dist"];
const DOC_ORDER = ["README.md", "purpose.md", "architecture.md", "running.md", "how-to.md"];

const at = (p) => join(root, p);
const read = (p) => readFile(at(p), "utf8");
const ifExists = (p) => (p && existsSync(at(p)) ? p : null);

/** Files under `dir`, as sorted repo-relative paths. */
async function walk(dir, keep = () => true) {
  if (!existsSync(at(dir))) return [];
  const out = [];
  for (const e of await readdir(at(dir), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.name === "node_modules") continue;
    if (e.isDirectory()) out.push(...(await walk(p, keep)));
    else if (keep(p)) out.push(p);
  }
  return out.sort();
}

const isMd = (p) => /\.md$/i.test(p);

/** Where a published Markdown file lives in the site (mirrored by docs/viewer/md-viewer.ts). */
function sitePath(source) {
  if (source.startsWith("docs/")) return source.slice(5);
  if (source.startsWith(".claude/skills/")) return `repo/skills/${source.slice(15)}`;
  return /^(README\.md$|reports\/|research_notes\/)/.test(source) ? `repo/${source}` : source;
}

function frontMatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  const meta = {};
  let key = null;
  for (const line of m ? m[1].split(/\r?\n/) : []) {
    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (kv) {
      key = kv[1];
      meta[key] = /^[>|][+-]?$/.test(kv[2]) ? "" : kv[2].replace(/^(["'])(.*)\1$/, "$2");
    } else if (key && line.trim()) meta[key] = `${meta[key]} ${line.trim()}`.trim();
  }
  return meta;
}

async function titleOf(source) {
  const text = (await read(source)).replace(/^---\r?\n[\s\S]*?\r?\n---/, "").replace(/```[\s\S]*?```/g, "");
  const h1 = /^#\s+(.+)$/m.exec(text)?.[1] ?? /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(text)?.[1];
  const clean = h1?.replace(/<[^>]+>|!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "").trim();
  return clean || basename(source, ".md").replace(/[-_]/g, " ");
}

async function docEntry(source, group) {
  return { group, title: await titleOf(source), path: sitePath(source), source };
}

async function collectSkills() {
  const skills = [];
  if (!existsSync(at(".claude/skills"))) return skills;
  const dirs = (await readdir(at(".claude/skills"), { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  for (const dir of dirs) {
    const source = `.claude/skills/${dir}/SKILL.md`;
    if (!existsSync(at(source))) continue;
    const meta = frontMatter(await read(source));
    const name = meta.name || dir;
    const references = [];
    for (const ref of await walk(`.claude/skills/${dir}`, (p) => isMd(p) && p !== source)) {
      references.push({ title: await titleOf(ref), path: sitePath(ref) });
    }
    skills.push({ name, description: meta.description ?? "", category: name.split("-").pop(), path: sitePath(source), source, references });
  }
  return skills;
}

async function modelTestCount(slug) {
  let n = 0;
  for (const file of await walk(`${slug}/model`, (p) => /\.test\.m?js$/.test(p))) {
    n += (await read(file)).match(/^\s*(?:test|it)\(/gm)?.length ?? 0;
  }
  return n;
}

export async function collect() {
  const manifest = JSON.parse(await read("explainers.json"));
  const { version } = JSON.parse(await read("package.json"));
  const skills = await collectSkills();
  const explainers = [];
  const gallery = [];
  const docs = [];
  let modelTests = 0;

  for (const e of manifest.explainers) {
    const tests = await modelTestCount(e.slug);
    modelTests += tests;
    const poster = e.video ? ifExists(e.video.replace(/\.\w+$/, ".jpg")) : null;
    explainers.push({
      ...e,
      href: existsSync(at(`${e.slug}/index.html`)) ? `${e.slug}/` : null,
      poster,
      video: ifExists(e.video),
      report: ifExists(e.report) && sitePath(e.report),
      modelTests: tests,
    });
    const figures = await walk(`${e.slug}/figures/dist`, (p) => p.endsWith(".html") && !/(\.fragment|-light)\.html$/.test(p));
    for (const file of figures) {
      const title = /<title>([^<]*)<\/title>/i.exec(await read(file))?.[1].trim();
      gallery.push({ kind: "figure", title: title || basename(file, ".html"), href: file, explainer: e.title });
    }
  }
  for (const file of await walk("docs/diagrams", (p) => /\.(mmd|svg|png)$/.test(p))) {
    const title = basename(file).replace(/\.\w+$/, "").replace(/[-_]/g, " ");
    gallery.push({ kind: file.endsWith(".mmd") ? "mermaid" : "image", title: title[0].toUpperCase() + title.slice(1), href: file.slice(5), explainer: null });
  }

  const guides = await walk("docs", (p) => isMd(p) && p !== "docs/CHECKPOINT.md" && !/^docs\/(shots|viewer|assets\/_)/.test(p));
  const rank = (p) => {
    const i = DOC_ORDER.indexOf(p.slice(5));
    return i < 0 ? DOC_ORDER.length : i;
  };
  guides.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  for (const p of guides) docs.push(await docEntry(p, "Guides"));
  if (ifExists("README.md")) docs.push(await docEntry("README.md", "Project"));
  for (const p of await walk("reports", isMd)) docs.push(await docEntry(p, "Reports"));
  for (const p of await walk("research_notes", isMd)) docs.push(await docEntry(p, "Research notes"));
  for (const e of manifest.explainers) {
    for (const part of ["assets", "model", "figures/dist"]) {
      for (const p of await walk(`${e.slug}/${part}`, isMd)) docs.push(await docEntry(p, "Explainer material"));
    }
  }
  for (const s of skills) docs.push(await docEntry(s.source, "Skills"));

  const icons = (await walk("docs/assets/icons", (p) => p.endsWith(".svg"))).map((p) => basename(p, ".svg"));
  const sum = (key) => manifest.explainers.reduce((n, e) => n + (e[key]?.length ?? 0), 0);
  return {
    site: { ...manifest.site, branch: BRANCH },
    version,
    counters: { explainers: manifest.explainers.length, figures: sum("figures"), widgets: sum("widgets"), skills: skills.length, modelTests },
    explainers,
    skills,
    gallery,
    docs,
    icons,
  };
}

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** Fill the generated regions of docs/index.html from the manifest (crawlers do not run scripts). */
function fillIndex(html, data) {
  const { name, tagline, pages, repo } = data.site;
  const [n, t, u] = [name, tagline, pages].map(escapeHtml);
  const head = `
  <title>${n}</title>
  <meta name="description" content="${t}">
  <link rel="canonical" href="${u}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${n}">
  <meta property="og:description" content="${t}">
  <meta property="og:url" content="${u}">
  <meta property="og:image" content="${u}assets/og.png">
  <meta name="twitter:card" content="summary_large_image">
  `;
  const regions = { head, tagline: t, name: n };
  for (const [key, value] of Object.entries(regions)) {
    html = html.replace(new RegExp(`(<!--gen:${key}-->)[\\s\\S]*?(<!--/gen-->)`, "g"), (_, a, b) => a + value + b);
  }
  const slug = new URL(repo).pathname.replace(/^\/|\/$/g, "");
  return html
    .replace(/data-repo="[^"]*"/, `data-repo="${escapeHtml(slug)}"`)
    .replace(/data-branch="[^"]*"/, `data-branch="${BRANCH}"`)
    .replace(/data-explainers="[^"]*"/, `data-explainers="${escapeHtml(data.explainers.map((e) => e.slug).join(" "))}"`)
    .replace(/(<a[^>]*\bdata-link="repo"[^>]*\bhref=")[^"]*(")/g, (_, a, b) => a + escapeHtml(repo) + b);
}

async function copyInto(out, source, target = source) {
  if (!existsSync(at(source))) return;
  await mkdir(dirname(join(out, target)), { recursive: true });
  await cp(at(source), join(out, target), {
    recursive: true,
    dereference: false,
    filter: (p) => !/(^|[\\/])(node_modules|\.DS_Store)$/.test(p),
  });
}

async function assemble(out, data) {
  if (out === root || root.startsWith(out + sep)) throw new Error("refusing to overwrite the repository");
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const skip = /^(CHECKPOINT\.md|shots|viewer|assets\/_.*)$/;
  await cp(at("docs"), out, { recursive: true, filter: (p) => !skip.test(p.slice(at("docs").length + 1).replaceAll(sep, "/")) });
  for (const e of data.explainers) {
    for (const part of EXPLAINER_PARTS) await copyInto(out, `${e.slug}/${part}`);
  }
  for (const d of data.docs) {
    if (!d.source.startsWith("docs/")) await copyInto(out, d.source, d.path);
  }
  for (const s of data.skills) {
    for (const r of s.references) await copyInto(out, `.claude/skills/${r.path.slice("repo/skills/".length)}`, r.path);
  }
}

async function main(argv) {
  const data = await collect();
  const json = `${JSON.stringify(data, null, 2)}\n`;
  const html = await read("docs/index.html");
  const filled = fillIndex(html, data);
  if (argv.includes("--check")) {
    const committed = existsSync(at(DATA)) ? await read(DATA) : "";
    const stale = [committed !== json && DATA, filled !== html && "docs/index.html"].filter(Boolean);
    if (stale.length) {
      console.error(`stale: ${stale.join(", ")} (run: node scripts/build-site.mjs)`);
      process.exitCode = 1;
    } else console.log("site catalogue is current");
    return;
  }
  await mkdir(dirname(at(DATA)), { recursive: true });
  await writeFile(at(DATA), json);
  if (filled !== html) await writeFile(at("docs/index.html"), filled);
  const i = argv.indexOf("--out");
  const out = resolve(root, i >= 0 ? argv[i + 1] : "_site");
  await assemble(out, data);
  const c = data.counters;
  console.log(`built ${basename(out)}/: ${c.explainers} explainer(s), ${c.skills} skill(s), ${data.docs.length} document(s), ${data.gallery.length} gallery item(s)`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
