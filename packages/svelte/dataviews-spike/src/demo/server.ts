/**
 * A plain Node server: GET / renders the page, GET /api/blocks answers one
 * page of records, and the built client is served from .demo/client.
 * `node src/demo/server.ts` after `bun run build:demo`; PORT moves it.
 */
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const entry = join(root, ".demo/server/entry-server.js");
const { readPage, renderPage } = (await import(
  entry
)) as typeof import("./entry-server.js");
const icons = resolve(root, "node_modules/@canonical/ds-assets/icons");
const types: Readonly<Record<string, string>> = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  try {
    if (url.pathname === "/" || url.pathname === "/field") {
      const page = renderPage(
        url.pathname + url.search,
        url.pathname === "/field" ? "field" : "checkboxes",
      );
      response.setHeader("content-type", "text/html; charset=utf-8");
      response.end(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Blocks</title>
<link rel="icon" href="data:,"><link rel="stylesheet" href="/client.css">${page.head}</head>
<body><div id="app">${page.body}</div>
<script type="application/json" id="handoff">${JSON.stringify(page.handoff).replaceAll("<", "\\u003c")}</script>
<script type="module" src="/client.js"></script></body></html>`);
      return;
    }
    if (url.pathname === "/api/blocks") {
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify(readPage(url.searchParams)));
      return;
    }
    const path = normalize(url.pathname);
    const file = path.startsWith("/icons/")
      ? join(icons, path.slice("/icons/".length))
      : join(root, ".demo/client", path);
    const content = await readFile(file);
    response.setHeader(
      "content-type",
      types[extname(file)] ?? "application/octet-stream",
    );
    response.end(content);
  } catch (error) {
    const missing = (error as NodeJS.ErrnoException).code === "ENOENT";
    response.statusCode = missing ? 404 : 500;
    response.end(missing ? "" : String((error as Error).stack));
  }
});
const port = Number(process.env["PORT"] ?? 6121);
server.listen(port, "127.0.0.1", () => {
  console.log(`http://127.0.0.1:${port}/`);
});
