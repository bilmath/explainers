// Shared by the tests: build the site into a temporary directory and serve it under a sub-path.
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync } from "node:fs";
import { mkdtemp, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../", import.meta.url));
export const buildScript = join(root, "scripts/build-site.mjs");

export async function buildSite() {
  const out = join(await mkdtemp(join(tmpdir(), "explainers-site-")), "site");
  execFileSync(process.execPath, [buildScript, "--out", out], { cwd: root, stdio: "pipe" });
  return out;
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".mp4": "video/mp4", ".vtt": "text/vtt" };

/** Serve `dir` below /explainers/, as GitHub Pages does, so root-absolute paths fail here too. */
export async function serve(dir) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    let file = path.startsWith("/explainers/") ? join(dir, path.slice("/explainers/".length)) : null;
    try {
      if (!file || !(file + sep).startsWith(dir + sep)) throw new Error("outside");
      if ((await stat(file)).isDirectory()) file = join(file, "index.html");
      await stat(file);
      res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "text/plain; charset=utf-8" });
      createReadStream(file).pipe(res);
    } catch {
      res.writeHead(404).end("404");
    }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { url: `http://127.0.0.1:${server.address().port}/explainers/`, close: () => server.close() };
}

export function chromePath() {
  const found = [process.env.CHROME_PATH, "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"].find((p) => p && existsSync(p));
  if (!found) throw new Error("No Chromium found; set CHROME_PATH");
  return found;
}
