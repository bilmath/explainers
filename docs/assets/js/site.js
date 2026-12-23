// Landing page: everything listed here comes from assets/data/site.json (scripts/build-site.mjs).
import { renderDiagram } from "./md-viewer.js";

const $ = (id) => document.getElementById(id);
const SVG = "http://www.w3.org/2000/svg";

/** Tiny DOM builder; text is always inserted as text, never as markup. */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) el.setAttribute(k, v);
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

const url = (path) => encodeURI(path);
const docLink = (path, label, cls) => h("a", { href: `?doc=${encodeURIComponent(path)}`, "data-md": path, class: cls }, label);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function setIcon(el, name, icons) {
  if (icons.includes(name)) el.style.setProperty("--icon", `url("${new URL(`assets/icons/${name}.svg`, document.baseURI)}")`);
  else el.hidden = true;
}

function codeBlock(id, text) {
  return h("div", { class: "code" }, h("pre", { tabindex: "0" }, h("code", { id }, text)), h("button", { type: "button", class: "copy", "data-copy": id }, "Copy"));
}

function cloneLines(site) {
  const dir = site.repo.replace(/\/$/, "").split("/").pop();
  return [`git clone ${site.repo}.git`, `cd ${dir}`];
}

function counters({ counters: c }) {
  const labels = { explainers: "explainers", figures: "figures", widgets: "widgets", skills: "skills", modelTests: "model tests" };
  $("counters").replaceChildren(
    ...Object.entries(labels)
      .filter(([key]) => c[key] > 0)
      .map(([key, label]) => h("div", { "data-counter": key }, h("dt", {}, c[key] === 1 ? label.replace(/s$/, "") : label), h("dd", {}, String(c[key])))),
  );
}

function explainers({ explainers: list, icons, site }) {
  $("explainer-list").replaceChildren(
    ...list.map((e, i) => {
      const topics = h("ul", { class: "tags", "aria-label": "Topics" }, e.topics.map((t) => {
        const ico = h("span", { class: "ico", "aria-hidden": "true" });
        setIcon(ico, t, icons);
        return h("li", {}, ico, t);
      }));
      const made = [
        e.figures?.length && plural(e.figures.length, "figure"),
        e.widgets?.length && plural(e.widgets.length, "widget"),
        e.modelTests && plural(e.modelTests, "model test"),
      ].filter(Boolean).join(" · ");
      const body = [
        h("h3", {}, e.title),
        h("p", {}, e.summary),
        topics,
        h("p", {}, [e.level && `Level: ${e.level}`, made].filter(Boolean).join(" · ")),
        h("div", { class: "actions" },
          e.href ? h("a", { class: "button primary", href: url(e.href) }, "Open the explainer") : h("span", {}, "Page not built yet"),
          e.video && h("a", { class: "button", href: url(e.video) }, "Watch the video"),
          e.report && docLink(e.report, "Read the report", "button")),
      ];
      if (i > 0) return h("li", { class: "card" }, body);
      return h("li", { class: `card featured${e.poster ? "" : " no-poster"}` },
        e.poster && h("img", { src: url(e.poster), alt: `Video poster for ${e.title}`, loading: "lazy" }),
        h("div", {}, body));
    }),
  );
}

function pipeline({ icons }) {
  const stages = [
    ["research", "Research", "sources, report"],
    ["model", "Truth model", "tested code"],
    ["figure", "Figures", "isometric SVG"],
    ["widget", "Page", "prose, widgets"],
    ["video", "Video", "rendered walkthrough"],
    ["skill", "Verify", "tests, screenshots"],
  ];
  const el = (tag, attrs, text) => {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text) n.textContent = text;
    return n;
  };
  const draw = (tall) => {
    const [w, hgt, step] = [tall ? 250 : 150, tall ? 70 : 130, tall ? 96 : 176];
    const size = tall ? [250, 6 * step - 26] : [6 * step - 26, 130];
    const svg = el("svg", { viewBox: `-2 -2 ${size[0] + 4} ${size[1] + 4}`, class: tall ? "tall" : "wide", role: "img" });
    svg.append(el("title", {}, `Pipeline: ${stages.map((s) => s[1].toLowerCase()).join(", then ")}.`));
    stages.forEach(([icon, name, note], i) => {
      const [x, y] = tall ? [0, i * step] : [i * step, 0];
      svg.append(el("rect", { x, y, width: w, height: hgt, rx: 10, fill: "#0b1428", stroke: i === 1 ? "#00e5ff" : "#38bdf8", "stroke-width": i === 1 ? 2.5 : 1 }));
      const [cx, ix, iy, ty] = tall ? [x + 140, x + 20, y + 21, y + 31] : [x + w / 2, x + w / 2 - 16, y + 16, y + 82];
      if (icons.includes(icon)) {
        // A luminance mask turns the dark currentColor strokes into the accent colour.
        const id = `ico-${tall ? "t" : "w"}-${i}`;
        const mask = el("mask", { id, maskUnits: "userSpaceOnUse", x: ix, y: iy, width: 32, height: 32, style: "mask-type:alpha" });
        mask.append(el("image", { href: `assets/icons/${icon}.svg`, x: ix, y: iy, width: 32, height: 32 }));
        svg.append(mask, el("rect", { x: ix, y: iy, width: 32, height: 32, fill: "#00e5ff", mask: `url(#${id})` }));
      }
      svg.append(el("text", { x: cx, y: ty, "text-anchor": "middle", fill: "#f0f6fc", "font-size": 16, "font-weight": 700 }, name));
      svg.append(el("text", { x: cx, y: ty + 22, "text-anchor": "middle", fill: "#a5b4c8", "font-size": 12.5 }, note));
      if (i < stages.length - 1) {
        const d = tall ? `M125 ${y + hgt + 4}v16m-5 -6l5 6l5 -6` : `M${x + w + 4} 65h16m-6 -5l6 5l-6 5`;
        svg.append(el("path", { d, fill: "none", stroke: "#00e5ff", "stroke-width": 2 }));
      }
    });
    return svg;
  };
  $("pipeline").replaceChildren(draw(false), draw(true));
}

function gallery({ gallery: items }) {
  const list = $("gallery-list");
  if (!items.length) {
    list.replaceChildren(h("li", { class: "card" }, h("p", {}, "No figures or diagrams have been built yet.")));
    return;
  }
  const lazy = new IntersectionObserver((entries, observer) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      mermaidInto(target, target.dataset.src);
    }
  });
  list.replaceChildren(
    ...items.map((item) => {
      const preview = h("div", { class: "preview" });
      if (item.kind === "figure") preview.append(h("iframe", { src: url(item.href), title: `Preview: ${item.title}`, loading: "lazy", tabindex: "-1" }));
      else if (item.kind === "image") preview.append(h("img", { src: url(item.href), alt: item.title, loading: "lazy" }));
      else {
        preview.dataset.src = item.href;
        lazy.observe(preview);
      }
      const button = h("button", { type: "button" }, "Enlarge");
      button.addEventListener("click", () => zoom(item));
      const kind = item.kind === "figure" ? `Interactive figure · ${item.explainer}` : "Architecture diagram";
      return h("li", { class: "card" }, preview, h("h3", {}, item.title), h("p", {}, kind), h("div", { class: "actions" }, button));
    }),
  );
}

async function mermaidInto(el, path) {
  const res = await fetch(url(path));
  if (res.ok) await renderDiagram(el, await res.text());
}

function zoom(item) {
  const body = $("zoom-body");
  $("zoom-title").textContent = item.title;
  $("zoom-open").href = url(item.href);
  body.replaceChildren();
  $("zoom").showModal();
  if (item.kind === "figure") body.append(h("iframe", { src: url(item.href), title: item.title }));
  else if (item.kind === "image") body.append(h("img", { src: url(item.href), alt: item.title }));
  else mermaidInto(body, item.href);
}

function skills({ skills: list, site }) {
  const search = $("skill-search");
  let kind = "all";
  const cards = list.map((s) => {
    const card = h("li", { class: "card", "data-skill": s.name },
      h("h3", {}, s.name),
      h("p", {}, s.description),
      h("div", { class: "actions" },
        docLink(s.path, "Read SKILL.md", "button"),
        h("a", { class: "button", href: `${site.repo}/tree/${site.branch}/${url(s.source.replace(/\/SKILL\.md$/, ""))}` }, "Source")));
    return { card, kind: s.category, text: `${s.name} ${s.description}`.toLowerCase() };
  });
  const apply = () => {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const c of cards) {
      const match = (kind === "all" || c.kind === kind) && words.every((w) => c.text.includes(w));
      c.card.hidden = !match;
      if (match) shown++;
    }
    $("skill-status").textContent = `Showing ${shown} of ${plural(cards.length, "skill")}`;
  };
  const pills = ["all", ...new Set(list.map((s) => s.category))].map((k) => {
    const b = h("button", { type: "button", "aria-pressed": String(k === "all") }, k);
    b.addEventListener("click", () => {
      kind = k;
      for (const other of $("skill-pills").children) other.setAttribute("aria-pressed", String(other === b));
      apply();
    });
    return b;
  });
  $("skill-pills").replaceChildren(...pills);
  $("skill-list").replaceChildren(...cards.map((c) => c.card));
  search.addEventListener("input", apply);
  apply();
}

function recipes(data) {
  const clone = cloneLines(data.site);
  const preview = ["node scripts/build-site.mjs", "node scripts/serve.mjs", "# then open http://localhost:4173/_site/"];
  $("hero-quickstart").textContent = [...clone, ...preview].join("\n");
  const list = [
    ["Preview the site", "Build the publishable folder and serve it over HTTP.", preview],
    ["Run the checks", "Catalogue freshness, links, counters and the Markdown fidelity test (needs Chromium).", ["npm ci", "npm test"]],
    ["Refresh the catalogue", "After adding a skill, explainer or document.", ["node scripts/build-site.mjs", "node scripts/build-site.mjs --check"]],
    ["Rebuild the Markdown viewer", "Type-check and bundle the viewer with its pinned dependencies.", ["npm ci", "npm run build:viewer"]],
  ];
  const tested = data.explainers.filter((e) => e.modelTests).map((e) => `node --test ${e.slug}/model/*.test.mjs`);
  if (tested.length) list.push(["Test the models", "The tests behind every number on the pages.", tested]);
  if (data.skills.length) {
    list.push(["Reuse the skills elsewhere", "Run from the directory that holds both checkouts.", [
      "mkdir -p your-repo/.claude/skills",
      `cp -r ${data.site.repo.split("/").pop()}/.claude/skills/math-* your-repo/.claude/skills/`,
    ]]);
  }
  $("recipe-list").replaceChildren(
    ...list.map(([title, note, lines], i) => h("li", { class: "card" }, h("h3", {}, title), h("p", {}, note), codeBlock(`recipe-${i}`, lines.join("\n")))),
  );
}

function docs({ docs: list }) {
  const groups = Map.groupBy(list, (d) => d.group);
  $("doc-groups").replaceChildren(
    ...[...groups].map(([group, entries]) =>
      h("div", { class: "doc-group" }, h("h3", {}, group),
        h("ul", { class: "cards" }, entries.map((d) =>
          h("li", { class: "card" },
            docLink(d.path, d.title),
            h("code", {}, d.source),
            h("a", { href: url(d.path), download: d.path.split("/").pop(), "aria-label": `Download raw Markdown: ${d.title}` }, "raw")))))),
  );
}

document.addEventListener("click", async (ev) => {
  const button = ev.target.closest("[data-copy]");
  if (!button) return;
  const source = $(button.dataset.copy);
  try {
    await navigator.clipboard.writeText(source.textContent);
    button.textContent = "Copied";
  } catch {
    getSelection().selectAllChildren(source);
    button.textContent = "Selected";
  }
  setTimeout(() => (button.textContent = "Copy"), 1200);
});

// Light dismiss for browsers without <dialog closedby>.
$("zoom").addEventListener("click", (ev) => ev.target === ev.currentTarget && ev.currentTarget.close());
$("zoom").addEventListener("close", () => $("zoom-body").replaceChildren());

const res = await fetch("assets/data/site.json", { cache: "no-cache" });
const data = await res.json();
for (const icon of document.querySelectorAll("h2 [data-icon]")) setIcon(icon, icon.dataset.icon, data.icons);
$("version").textContent = data.version;
for (const render of [counters, explainers, pipeline, gallery, skills, recipes, docs]) render(data);
document.documentElement.dataset.ready = "true";
// Content arrived after the browser tried the fragment, so scroll to it again.
if (location.hash && !new URLSearchParams(location.search).has("doc")) document.getElementById(location.hash.slice(1))?.scrollIntoView();
