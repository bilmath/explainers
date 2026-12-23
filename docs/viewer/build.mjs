// Rebuild the Markdown viewer bundle and vendor its stylesheets (npm run build:viewer).
import { cp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../../", import.meta.url));
const js = join(root, "docs/assets/js");
const css = join(root, "docs/assets/css");
const mod = (p) => join(root, "node_modules", p);

await rm(join(js, "chunks"), { recursive: true, force: true });
await rm(join(css, "fonts"), { recursive: true, force: true });
await mkdir(css, { recursive: true });
await build({
  absWorkingDir: root,
  entryPoints: ["docs/viewer/md-viewer.ts"],
  bundle: true,
  format: "esm",
  splitting: true,
  minify: true,
  target: "es2022",
  outdir: "docs/assets/js",
  entryNames: "md-viewer",
  chunkNames: "chunks/[name]-[hash]",
  legalComments: "eof",
});
await cp(mod("katex/dist/katex.min.css"), join(css, "katex.min.css"));
await cp(mod("katex/dist/fonts"), join(css, "fonts"), { recursive: true });
await cp(mod("highlight.js/styles/github-dark.min.css"), join(css, "hljs.css"));
await cp(mod("github-markdown-css/github-markdown-dark.css"), join(css, "github-markdown-dark.css"));
