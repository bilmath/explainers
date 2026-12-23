#!/usr/bin/env node
// Builds index.html from src/page.html. Zero dependencies.
//   <!-- model: name -->   replaced by generators[name](), computed from model/
//   <!-- figure: NAME -->  inlines figures/dist/NAME.fragment.html (plus NAME.live.js and iso.css)
//   [@key]                 numbered citation to <li id="src-key"> in the sources list
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as P from "./model/pareto.mjs";
import { IDS, OPTIONS, POINTS, SENSE, REFERENCE } from "./model/data.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const path = (...parts) => join(here, ...parts);
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

// ---- generated from the model --------------------------------------------------------------
const names = (indices) => indices.map((i) => IDS[i]);
const list = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`);
const num = (v) => v.toFixed(1);

const front = P.frontier(POINTS, SENSE);
const dent = P.unsupported2D(POINTS, SENSE);
const weak = P.weaklyEfficient(POINTS, SENSE).filter((i) => !front.includes(i));
const ranks = P.ranks(POINTS, SENSE);

const generators = {
  "options-table": () => {
    const rows = OPTIONS.map((o, i) => {
      const by = names(P.dominatorsOf(POINTS, i, SENSE));
      let verdict;
      if (!by.length) {
        verdict = dent.includes(i)
          ? `<span class="verdict verdict-dent">&#9670; Frontier<small>in a dent</small></span>`
          : `<span class="verdict verdict-front">&#9679; Frontier</span>`;
      } else {
        const note = weak.includes(i) ? "<small>weakly efficient</small>" : "";
        verdict = `<span class="verdict verdict-out">&#9675; Dominated by ${list(by)}${note}</span>`;
      }
      return `<tr><th scope="row">${o.id}</th><td data-label="Cost ($100)">${num(o.cost)}</td><td data-label="Time (hours)">${num(o.time)}</td><td data-label="Verdict">${verdict}</td></tr>`;
    }).join("\n");
    return `<div class="table-wrap" role="region" aria-labelledby="trip-cap" tabindex="0">
<table>
<caption id="trip-cap">Twelve ways to make one trip. Smaller is better for both cost and time. The numbers are made up for teaching.</caption>
<thead><tr><th scope="col">Option</th><th scope="col">Cost ($100)</th><th scope="col">Time (hours)</th><th scope="col">Verdict</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>`;
  },
  "frontier-list": () => list(names(front)),
  "dent-list": () => list(names(dent)),
  "weight-winners": () => {
    const pct = (w) => `${Math.round(w * 100)}%`;
    const rows = P.weightSweep2D(POINTS, SENSE)
      .map((s) => `<tr><th scope="row">${pct(s.from)} to ${pct(s.to)}</th><td data-label="Winner">${IDS[s.index]}</td></tr>`)
      .join("");
    return `<table class="numbers"><caption>Who wins as the weight on cost grows (the rest of the weight is on time). Percentages are rounded.</caption><thead><tr><th scope="col">Weight on cost</th><th scope="col">Winner</th></tr></thead><tbody>${rows}</tbody></table>`;
  },
  "max-frontier": () => list(names(P.frontier(POINTS, ["max", "max"])).sort()),
  ideal: () => `(${P.ideal(POINTS, SENSE).map(num).join(", ")})`,
  nadir: () => `(${P.nadir(POINTS, SENSE).map(num).join(", ")})`,
  layers: () => {
    const items = [];
    for (let k = 1; k <= Math.max(...ranks); k++) {
      items.push(`<li>Layer ${k}: ${list(IDS.filter((_, i) => ranks[i] === k))}</li>`);
    }
    return `<ul>${items.join("")}</ul>`;
  },
  hypervolume: () => P.hypervolume2D(POINTS, REFERENCE, SENSE).toFixed(2),
  "dimension-table": () => {
    const rows = [2, 3, 5, 10]
      .map((d) => `<tr><th scope="row">${d}</th><td data-label="Expected non-dominated">${P.expectedFrontierSize(100, d).toFixed(1)}</td></tr>`)
      .join("");
    return `<table class="numbers"><caption>100 random options with independent scores: how many are expected to be non-dominated.</caption><thead><tr><th scope="col">Objectives</th><th scope="col">Expected non-dominated, out of 100</th></tr></thead><tbody>${rows}</tbody></table>`;
  },
  transcript: () => {
    const file = path("assets/video/pareto-frontier.transcript.md");
    if (!existsSync(file)) return "<p>The transcript is added when the video is rendered.</p>";
    // The transcript is paragraphs with **bold** and _italic_ only.
    return readFileSync(file, "utf8")
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter((block) => block && !block.startsWith("#"))
      .map((block) => `<p>${esc(block).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/^_([\s\S]+)_$/, "<em>$1</em>")}</p>`)
      .join("\n");
  },
};
// ---- generic build ---------------------------------------------------------------------
let html = readFileSync(path("src/page.html"), "utf8");
const warnings = [];

html = html.replace(/<!--\s*model:\s*([\w-]+)\s*-->/g, (_, name) => {
  if (!generators[name]) throw new Error(`Unknown model marker: ${name}`);
  return String(generators[name]());
});

const keys = [...html.matchAll(/<li id="src-([\w-]+)"/g)].map((m) => m[1]);
html = html.replace(/\[@([\w-]+)\]/g, (_, key) => {
  const n = keys.indexOf(key) + 1;
  if (!n) throw new Error(`Unknown citation: ${key}`);
  return `<sup class="ref"><a href="#src-${key}" aria-label="Source ${n}">${n}</a></sup>`;
});

// Keep punctuation on the same line as the inline formula it follows.
html = html.replace(/<math(?![^>]*display="block")[^>]*>(?:(?!<\/math>)[\s\S])*<\/math>[.,;:]/g, '<span class="nowrap">$&</span>');

const scripts = [];
let figures = 0;
html = html.replace(/<!--\s*figure:\s*([\w-]+)\s*-->/g, (_, name) => {
  const fragment = path("figures/dist", `${name}.fragment.html`);
  if (!existsSync(fragment)) {
    warnings.push(`figure "${name}" is missing, placeholder inserted`);
    return `<figure class="wide placeholder"><figcaption>Placeholder: figure "${name}" has not been built yet.</figcaption></figure>`;
  }
  figures++;
  const live = path("figures/dist", `${name}.live.js`);
  if (existsSync(live)) scripts.push(readFileSync(live, "utf8"));
  else warnings.push(`figure "${name}" has no live script`);
  return `<div class="wide">\n${readFileSync(fragment, "utf8").trim()}\n</div>`;
});

const iso = path("figures/dist/iso.css");
if (figures && existsSync(iso)) {
  const css = readFileSync(iso, "utf8").replace(/@(charset|import)\b[^;]*;/g, "").replace(/<\/style/gi, "<\\/style");
  html = html.replace("</head>", () => `<style>\n@layer figures {\n${css}\n}\n</style>\n</head>`);
} else if (figures) warnings.push("figures/dist/iso.css is missing");

if (scripts.length) {
  const tags = scripts.map((s) => `<script type="module">\n${s.replace(/<\/script/gi, "<\\/script")}\n</script>`).join("\n");
  html = html.replace("</body>", () => `${tags}\n</body>`);
}

html = html.replace("<!DOCTYPE html>", "<!DOCTYPE html>\n<!-- Generated by build.mjs from src/page.html. Do not edit. -->");
writeFileSync(path("index.html"), html);
for (const w of warnings) console.warn(`warning: ${w}`);
console.log(`wrote index.html (${(html.length / 1024).toFixed(0)} KiB, ${figures} figures, ${warnings.length} warnings)`);
