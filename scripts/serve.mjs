#!/usr/bin/env node
// Static file server for this repository.
// Usage: node scripts/serve.mjs [folder] [port]   (folder defaults to the repository root, port to 4173)
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const portArg = args.find((a) => /^\d+$/.test(a));
const dirArg = args.find((a) => !/^\d+$/.test(a));
const root = dirArg ? resolve(dirArg) : resolve(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(portArg ?? process.env.PORT ?? 4173);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".vtt": "text/vtt; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

const fail = (res, code) => res.writeHead(code, { "content-type": "text/plain" }).end(`${code}\n`);

createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") return fail(res, 405);
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    return fail(res, 400);
  }
  // No traversal and no dot files.
  if (pathname.includes("\0") || pathname.split(/[/\\]/).some((part) => part.startsWith("."))) return fail(res, 404);
  let file = join(root, pathname);
  if (file !== root && !file.startsWith(root + sep)) return fail(res, 404);
  try {
    let info = await stat(file);
    if (info.isDirectory()) {
      if (!pathname.endsWith("/")) return res.writeHead(301, { location: `${encodeURI(pathname.replace(/^\/+/, "/"))}/` }).end();
      file = join(file, "index.html");
      info = await stat(file);
    }
    const headers = {
      "content-type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream",
      "cache-control": "no-cache",
      "accept-ranges": "bytes",
    };
    let status = 200;
    let start = 0;
    let end = info.size - 1;
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? "");
    if (range && (range[1] || range[2])) {
      if (range[1]) {
        start = Number(range[1]);
        if (range[2]) end = Math.min(end, Number(range[2]));
      } else start = Math.max(0, info.size - Number(range[2]));
      if (start > end || start >= info.size) {
        return res.writeHead(416, { "content-range": `bytes */${info.size}` }).end();
      }
      status = 206;
      headers["content-range"] = `bytes ${start}-${end}/${info.size}`;
    }
    headers["content-length"] = Math.max(0, end - start + 1);
    res.writeHead(status, headers);
    if (req.method === "HEAD" || info.size === 0) return res.end();
    createReadStream(file, { start, end }).on("error", () => res.destroy()).pipe(res);
  } catch {
    fail(res, 404);
  }
}).listen(port, "127.0.0.1", () => console.log(`serving on http://localhost:${port}/`));
