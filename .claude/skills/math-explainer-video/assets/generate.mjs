// Skeleton. Copy to <Concept>/video/generate.mjs, then replace the model import and the scene data.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
// import * as M from "../model/<concept>.mjs";
// import { ... } from "../model/data.mjs";

const here = (p) => new URL(p, import.meta.url);
const DURATION = 8;

// Compute every item, result and name from the model; throw if the storyboard's claim stops being true.
const data = { duration: DURATION, items: [{ id: "A", x: 1, y: 9 }, { id: "B", x: 2, y: 6.5 }] };

const captions = [
  // [start, end, headline, second line]
  [0, 3, "Title", "The question"],
  [3, DURATION, "Takeaway.", "One sentence."],
];
data.captions = captions.map(([start, end]) => ({ start, end }));

mkdirSync(here("assets/vendor/"), { recursive: true });
copyFileSync(here("node_modules/gsap/dist/gsap.min.js"), here("assets/vendor/gsap.min.js"));
writeFileSync(here("assets/scene-data.js"), `window.SCENE = ${JSON.stringify(data)};\n`);

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const clips = captions
  .map(([a, b, h, s], k) => `      <div id="cap${k}" class="clip cap" data-start="${a}" data-duration="${b - a}" data-track-index="1"${k === 0 ? " data-hold" : ""}><div class="fade" id="fade${k}"><div class="h">${esc(h)}</div><div class="s">${esc(s)}</div></div></div>`)
  .join("\n");
writeFileSync(here("index.html"), readFileSync(here("src/composition.src"), "utf8").replace("<!--CAPTIONS-->", clips).replaceAll("__DURATION__", String(DURATION)));

// Captions and transcript come from the same list. Move these next to the MP4.
const stamp = (s) => `00:00:${s.toFixed(3).padStart(6, "0")}`; // under 60 s only
writeFileSync(here("captions.vtt"), "WEBVTT\n\n" + captions.map(([a, b, h, s], k) => `${k + 1}\n${stamp(a)} --> ${stamp(b)}\n${h}\n${s}\n`).join("\n"));
writeFileSync(here("transcript.md"), captions.map(([a, b, h, s]) => `**${a}–${b} s.** "${h}" "${s}"\n`).join("\n"));
