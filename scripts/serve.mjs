// Serves dist/ with the headers from _headers, as the host would. Usage: node scripts/serve.mjs [port]
import { readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";

const root = resolve("dist");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };
const headers = Object.fromEntries(
  readFileSync(join(root, "_headers"), "utf8")
    .split(/\r?\n/)
    .filter((line) => /^\s+\S+:/.test(line))
    .map((line) => [line.slice(0, line.indexOf(":")).trim(), line.slice(line.indexOf(":") + 1).trim()]),
);

createServer((request, response) => {
  const path = new URL(request.url, "http://x").pathname;
  const file = join(root, path === "/" ? "index.html" : path);
  if (!file.startsWith(root + sep) || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
    return response.writeHead(404, headers).end("Not found");
  }
  const type = types[extname(file)] ?? "application/octet-stream";
  response.writeHead(200, { ...headers, "Content-Type": type, "Content-Encoding": "gzip" });
  response.end(gzipSync(readFileSync(file)));
}).listen(Number(process.argv[2] ?? 4179));
