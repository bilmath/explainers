#!/usr/bin/env node
// Scaffold a new concept folder: node new-explainer.mjs <folder> "<Title>"
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [folder, title] = process.argv.slice(2);
if (!folder || !title) {
  console.error('usage: node new-explainer.mjs <folder> "<Title>"');
  process.exit(1);
}
const assets = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
const out = resolve(folder);
if (existsSync(out) && readdirSync(out).length) {
  console.error(`refusing to write into a non-empty folder: ${folder}`);
  process.exit(1);
}
for (const d of ["src", "model", "figures/dist", "assets/widgets"]) mkdirSync(join(out, d), { recursive: true });

copyFileSync(join(assets, "explainer.css"), join(out, "assets/explainer.css"));
copyFileSync(join(assets, "explainer.js"), join(out, "assets/explainer.js"));
copyFileSync(join(assets, "build.mjs"), join(out, "build.mjs"));
if (existsSync(join(assets, "plot-kit.js"))) copyFileSync(join(assets, "plot-kit.js"), join(out, "assets/widgets/plot-kit.js"));

const safe = title.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const page = readFileSync(join(assets, "page.template.html"), "utf8").replaceAll("{{TITLE}}", () => safe);
writeFileSync(join(out, "src/page.html"), page);
writeFileSync(join(out, "assets/concept.css"), "/* Concept-specific styles only. */\n@layer components {\n}\n");
writeFileSync(join(out, "assets/widgets/index.js"), "// Import and define this concept's custom elements here.\nexport {};\n");

console.log(`created ${folder}\nnext: edit src/page.html, then run: node ${join(folder, "build.mjs")}`);
