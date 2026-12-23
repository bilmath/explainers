/**
 * md-viewer.ts: full-fidelity GitHub-flavoured Markdown viewer for a GitHub Pages docs hub.
 *
 * Renders what github.com renders: GFM tables, task lists, strikethrough, autolinks,
 * heading anchors (GitHub slugs), footnotes, alerts (> [!NOTE]), syntax-highlighted code,
 * Mermaid diagrams, KaTeX math ($…$, $$…$$), YAML front matter as a table, and sanitized raw
 * HTML (<details>, <kbd>, <sup>, <img width>, <picture>). Every document gets View raw,
 * Download .md, View on GitHub and Copy Markdown controls.
 *
 * Host markup (docs/index.html):
 *   <section id="md-viewer" hidden data-repo="OWNER/REPO" data-branch="main" data-docs-root="docs/">
 *     <header class="md-toolbar">
 *       <span id="md-title"></span>
 *       <a id="md-raw" target="_blank" rel="noopener">View raw</a>
 *       <a id="md-download" download>Download .md</a>
 *       <a id="md-github" target="_blank" rel="noopener">View on GitHub</a>
 *       <button id="md-copy" type="button">Copy Markdown</button>
 *     </header>
 *     <nav id="md-toc" aria-label="On this page"></nav>
 *     <article id="md-body" class="markdown-body"></article>
 *   </section>
 *   Hub cards: <button data-md="purpose.md">Purpose</button> <a href="purpose.md" download>raw</a>
 *   Deep link: index.html?doc=usermanual/README.md#install
 *
 * Adapted for this repository: the site is assembled by scripts/build-site.mjs, so a
 * document's site path differs from its repository path (repo/… and repo/skills/…).
 * toSource/toSite mirror that mapping; relative links are resolved in repository space.
 */
import { Marked, type Tokens } from "marked";
import { gfmHeadingId } from "marked-gfm-heading-id";
import markedFootnote from "marked-footnote";
import markedAlert from "marked-alert";
import { markedHighlight } from "marked-highlight";
import markedKatex from "marked-katex-extension";
import hljs from "highlight.js/lib/common"; // ~40 common languages; import more with hljs.registerLanguage
import DOMPurify from "dompurify";

interface ViewerConfig {
  repo: string; // OWNER/REPO
  branch: string; // main
  docsRoot: string; // docs/ (path of the Pages root inside the repo)
  slugs: string[]; // explainer folders published under their own names
}

const $ = <T extends HTMLElement>(id: string): T | null => document.getElementById(id) as T | null;

function readConfig(root: HTMLElement): ViewerConfig {
  const docsRoot = (root.dataset.docsRoot ?? "docs/").replace(/^\/+/, "");
  return {
    repo: root.dataset.repo ?? "",
    branch: root.dataset.branch ?? "main",
    docsRoot: docsRoot && !docsRoot.endsWith("/") ? docsRoot + "/" : docsRoot,
    slugs: (root.dataset.explainers ?? "").split(" ").filter(Boolean),
  };
}

/* ---------- paths ---------- */

/** Accept only a relative .md path inside the Pages root: no scheme, no absolute path, no "..". */
export function normalizeDocPath(input: string | null | undefined, docsRoot = "docs/"): string | null {
  if (!input) return null;
  let p = safeDecode(input).trim().replace(/^\.?\/+/, "");
  if (docsRoot && p.startsWith(docsRoot)) p = p.slice(docsRoot.length);
  if (!/\.(md|markdown)$/i.test(p)) return null;
  if (p.includes("://") || p.startsWith("/") || p.split("/").includes("..")) return null;
  return p;
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

/** Site path (what the browser fetches) → path inside the repository. */
export function toSource(site: string, slugs: string[] = [], docsRoot = "docs/"): string {
  if (site.startsWith("repo/skills/")) return ".claude/skills/" + site.slice("repo/skills/".length);
  if (site.startsWith("repo/")) return site.slice("repo/".length);
  if (slugs.includes(site.split("/")[0])) return site;
  return docsRoot + site;
}

/** Repository path → site path, or null when the file is not published. */
export function toSite(repo: string, slugs: string[] = [], docsRoot = "docs/"): string | null {
  if (repo.startsWith(docsRoot)) {
    const p = repo.slice(docsRoot.length);
    return p === "CHECKPOINT.md" || /^(shots|viewer)\//.test(p) ? null : p;
  }
  const [top, ...rest] = repo.split("/");
  if (slugs.includes(top)) {
    const p = rest.join("/");
    if (p === "" || p === "index.html") return `${top}/${p}`;
    return /^(assets|model|figures\/dist)\//.test(p) ? repo : null;
  }
  if (repo === "README.md" || /^(reports|research_notes)\/.+\.md$/i.test(repo)) return "repo/" + repo;
  if (/^\.claude\/skills\/.+\.md$/i.test(repo)) return "repo/skills/" + repo.slice(".claude/skills/".length);
  return null;
}

/** Resolve `href` against the directory of `basePath`; returns null when it escapes the root. */
export function resolveRelative(basePath: string, href: string): string | null {
  const stack = basePath.split("/").slice(0, -1);
  for (const part of href.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (!stack.length) return null;
      stack.pop();
    } else stack.push(part);
  }
  return stack.join("/");
}

const isExternal = (href: string) => /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//");

/* ---------- Markdown pipeline ---------- */

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Split YAML front matter off; GitHub shows it as a table, so do the same (flat keys only). */
export function splitFrontMatter(src: string): { meta: [string, string][]; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(src);
  if (!m) return { meta: [], body: src };
  const meta: [string, string][] = [];
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z0-9_.-]+):\s*(.*)$/.exec(line);
    if (kv) meta.push([kv[1], kv[2]]);
    else if (meta.length && line.trim()) meta[meta.length - 1][1] += " " + line.trim();
  }
  return { meta, body: src.slice(m[0].length) };
}

function buildMarked(): Marked {
  const md = new Marked(
    markedHighlight({
      emptyLangClass: "hljs",
      langPrefix: "hljs language-",
      highlight(code, lang) {
        if (lang === "mermaid") return code; // rendered later by Mermaid; leave untouched
        const language = hljs.getLanguage(lang) ? lang : "plaintext";
        return hljs.highlight(code, { language }).value;
      },
    }),
  );
  md.use({ gfm: true, breaks: false });
  md.use(gfmHeadingId());
  md.use(markedFootnote());
  md.use(markedAlert());
  md.use(markedKatex({ throwOnError: false, nonStandard: true }));
  md.use({
    renderer: {
      code(token: Tokens.Code): string | false {
        if ((token.lang ?? "").trim() === "mermaid") {
          return `<pre class="mermaid">${escapeHtml(token.text)}</pre>\n`;
        }
        return false; // fall through to marked-highlight
      },
    },
  });
  return md;
}

const marked = buildMarked();

/** Markdown → sanitized HTML string. Pure; unit-testable with jsdom. */
export function renderMarkdown(src: string): string {
  const { meta, body } = splitFrontMatter(src);
  let html = marked.parse(body, { async: false }) as string;
  if (meta.length) {
    const rows = meta.map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`).join("");
    html = `<table class="front-matter"><tbody>${rows}</tbody></table>\n` + html;
  }
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true, svg: true, mathMl: true }, // alerts use SVG icons; KaTeX emits MathML
    ADD_TAGS: ["details", "summary", "picture", "source", "kbd", "samp", "var"],
    ADD_ATTR: ["align", "open", "srcset", "media", "data-footnotes", "data-footnote-ref", "data-footnote-backref", "aria-hidden", "aria-label"],
    FORBID_TAGS: ["style", "form", "iframe", "object", "embed"],
  });
}

/* ---------- DOM post-processing ---------- */

function rewriteLinks(body: HTMLElement, docPath: string, cfg: ViewerConfig, open: (p: string, hash?: string) => void) {
  const base = toSource(docPath, cfg.slugs, cfg.docsRoot);
  // A leading "/" means the repository root, as on github.com.
  const inRepo = (p: string) => resolveRelative(p.startsWith("/") ? "" : base, safeDecode(p));
  body.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
    const href = a.getAttribute("href") ?? "";
    if (href.startsWith("#")) {
      a.addEventListener("click", (ev) => {
        ev.preventDefault();
        scrollToAnchor(href.slice(1));
        history.replaceState(history.state, "", `?doc=${encodeURIComponent(docPath)}${href}`);
      });
      return;
    }
    if (isExternal(href)) {
      if (/^https?:/i.test(href)) Object.assign(a, { target: "_blank", rel: "noopener noreferrer" });
      return;
    }
    const [pathPart, hash] = href.split("#", 2);
    const target = inRepo(pathPart);
    if (target === null) return;
    const site = toSite(target, cfg.slugs, cfg.docsRoot);
    const suffix = hash ? "#" + hash : "";
    const doc = site !== null && normalizeDocPath(site, "");
    if (doc) {
      a.href = `?doc=${encodeURIComponent(doc)}${suffix}`;
      a.addEventListener("click", (ev) => {
        if (ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
        ev.preventDefault();
        open(doc, hash);
      });
    } else if (site !== null) {
      a.setAttribute("href", (encodeURI(site) || "./") + suffix);
    } else if (cfg.repo) {
      a.href = `https://github.com/${cfg.repo}/blob/${cfg.branch}/${encodeURI(target)}${suffix}`;
    }
  });
  // Relative images/sources are relative to the .md file, not to index.html.
  body.querySelectorAll<HTMLImageElement | HTMLSourceElement>("img[src], source[srcset]").forEach((el) => {
    const attr = el.tagName === "IMG" ? "src" : "srcset";
    const v = el.getAttribute(attr) ?? "";
    if (!v || isExternal(v) || v.startsWith("data:")) return;
    const target = inRepo(v);
    if (target === null) return;
    const site = toSite(target, cfg.slugs, cfg.docsRoot);
    if (site !== null) el.setAttribute(attr, encodeURI(site));
    else if (cfg.repo) el.setAttribute(attr, `https://raw.githubusercontent.com/${cfg.repo}/${cfg.branch}/${encodeURI(target)}`);
    if (el instanceof HTMLImageElement) el.loading = "lazy";
  });
}

function addCopyButtons(body: HTMLElement) {
  body.querySelectorAll<HTMLPreElement>("pre:not(.mermaid)").forEach((pre) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "md-copy-code";
    btn.textContent = "Copy";
    btn.addEventListener("click", async () => {
      await navigator.clipboard.writeText(pre.querySelector("code")?.textContent ?? pre.textContent ?? "");
      btn.textContent = "Copied";
      setTimeout(() => (btn.textContent = "Copy"), 1200);
    });
    pre.prepend(btn);
  });
}

const scrollBehavior = (): ScrollBehavior => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

async function loadMermaid() {
  const { default: mermaid } = await import("mermaid"); // lazy: ~1 MB, only when there are diagrams
  const dark = matchMedia("(prefers-color-scheme: dark)").matches || document.documentElement.dataset.theme === "dark";
  mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: dark ? "dark" : "default" });
  return mermaid;
}

async function renderMermaid(body: HTMLElement) {
  const nodes = body.querySelectorAll<HTMLElement>("pre.mermaid");
  if (!nodes.length) return;
  const mermaid = await loadMermaid();
  try {
    await mermaid.run({ nodes: Array.from(nodes) });
  } catch (err) {
    console.warn("mermaid:", err); // a bad diagram shows its source and an error; it must not blank the page
  }
}

/** Draw one Mermaid source into `el` (used by the landing-page gallery). */
export async function renderDiagram(el: HTMLElement, source: string): Promise<void> {
  const pre = document.createElement("pre");
  pre.className = "mermaid";
  pre.textContent = source;
  el.replaceChildren(pre);
  await renderMermaid(el);
}

function buildToc(toc: HTMLElement | null, body: HTMLElement) {
  if (!toc) return;
  const items = Array.from(body.querySelectorAll<HTMLHeadingElement>("h2[id], h3[id]")).filter((h) => !h.closest("[data-footnotes]"));
  toc.hidden = items.length < 3;
  toc.innerHTML = items
    .map((h) => `<a class="toc-${h.tagName.toLowerCase()}" href="#${escapeHtml(h.id)}">${escapeHtml(h.textContent ?? "")}</a>`)
    .join("");
  toc.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", (ev) => {
      ev.preventDefault();
      scrollToAnchor(a.getAttribute("href")!.slice(1));
    }),
  );
}

/** Look inside the rendered document first, so a heading never collides with a page section id. */
function scrollToAnchor(id: string) {
  const name = CSS.escape(safeDecode(id));
  const el =
    document.querySelector(`#md-body #${name}, #md-body #user-content-${name}`) ?? document.getElementById(safeDecode(id));
  el?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
}

/* ---------- viewer ---------- */

export function initViewer(): void {
  const root = $("md-viewer");
  const body = $("md-body");
  if (!root || !body) return;
  const cfg = readConfig(root);
  const baseTitle = document.title;
  let currentSource = "";
  let currentDoc = "";

  function close() {
    root!.hidden = true;
    currentDoc = "";
    document.title = baseTitle;
  }

  async function openDoc(input: string, hash?: string, push = true) {
    const doc = normalizeDocPath(input, "");
    if (!doc) return;
    currentDoc = doc;
    const name = doc.split("/").pop()!;
    const source = encodeURI(toSource(doc, cfg.slugs, cfg.docsRoot));
    const local = encodeURI(doc);
    $("md-title")!.textContent = toSource(doc, cfg.slugs, cfg.docsRoot);
    const raw = $<HTMLAnchorElement>("md-raw");
    if (raw) raw.href = cfg.repo ? `https://raw.githubusercontent.com/${cfg.repo}/${cfg.branch}/${source}` : local;
    const dl = $<HTMLAnchorElement>("md-download");
    if (dl) { dl.href = local; dl.download = name; }
    const gh = $<HTMLAnchorElement>("md-github");
    if (gh) { gh.href = cfg.repo ? `https://github.com/${cfg.repo}/blob/${cfg.branch}/${source}` : local; gh.hidden = !cfg.repo; }

    root!.hidden = false;
    root!.setAttribute("aria-busy", "true");
    body!.innerHTML = `<p class="md-status">Loading <code>${escapeHtml(doc)}</code>…</p>`;
    if (push) history.pushState({ doc }, "", `?doc=${encodeURIComponent(doc)}${hash ? "#" + hash : ""}`);
    try {
      const res = await fetch(local, { cache: "no-cache" });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const text = await res.text();
      if (currentDoc !== doc) return; // a later click won
      currentSource = text;
      body!.innerHTML = renderMarkdown(currentSource);
      rewriteLinks(body!, doc, cfg, (p, h) => openDoc(p, h));
      addCopyButtons(body!);
      buildToc($("md-toc"), body!);
      document.title = `${name} · ${baseTitle}`;
      await renderMermaid(body!);
      if (hash) scrollToAnchor(hash);
      else {
        root!.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
        root!.focus({ preventScroll: true });
      }
    } catch (err) {
      body!.innerHTML = `<p class="md-status md-error">Could not load <code>${escapeHtml(doc)}</code>: ${escapeHtml(String(err))}. <a href="${escapeHtml(local)}">Open the raw file</a>.</p>`;
    } finally {
      root!.removeAttribute("aria-busy");
    }
  }

  $("md-copy")?.addEventListener("click", async (ev) => {
    const btn = ev.currentTarget as HTMLElement;
    await navigator.clipboard.writeText(currentSource);
    btn.textContent = "Copied";
    setTimeout(() => (btn.textContent = "Copy Markdown"), 1200);
  });
  $("md-close")?.addEventListener("click", () => {
    history.pushState(null, "", location.pathname);
    close();
  });
  // Delegated: hub and skill cards are rendered after this script runs.
  document.addEventListener("click", (ev) => {
    const el = (ev.target as Element).closest<HTMLElement>("[data-md]");
    if (!el || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault();
    openDoc(el.dataset.md!);
  });
  const fromUrl = () => {
    const q = new URLSearchParams(location.search).get("doc") ?? /^#doc=(.+)$/.exec(location.hash)?.[1];
    const hash = location.hash.startsWith("#doc=") ? undefined : location.hash.slice(1) || undefined;
    const doc = normalizeDocPath(q, "");
    if (!doc) close();
    else if (doc !== currentDoc) openDoc(doc, hash, false);
    else if (hash) scrollToAnchor(hash);
  };
  addEventListener("popstate", fromUrl);
  fromUrl();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initViewer);
  else initViewer();
}
