/**
 * The production preview server: the built client is served as files, and
 * every page is rendered by the built page step. Each step in `fetch`
 * answers the request or passes it on.
 */
import * as process from "node:process";
import {
  parseStaticPair,
  resolveStaticFile,
} from "@canonical/react-ssr/server";
// @ts-expect-error — importing a build artifact with no declarations
import page from "../../dist/server/page.js";
// @ts-expect-error — importing a build artifact with no declarations
import createSitemapRenderer from "../../dist/server/sitemap.js";

type Page = typeof import("./page.js").default;
type CreateSitemapRenderer = typeof import("../sitemap/renderer.js").default;

const PORT = Number(process.env.PORT) || 5174;
const staticMount = parseStaticPair(":dist/client");
const html = await Bun.file("dist/client/index.html").text();

async function serveFile(request: Request): Promise<Response | null> {
  const filePath = resolveStaticFile(
    new URL(request.url).pathname,
    staticMount,
  );
  if (!filePath) return null;

  const file = Bun.file(filePath);

  return (await file.exists()) ? new Response(file) : null;
}

async function renderSitemap(request: Request): Promise<Response | null> {
  if (new URL(request.url).pathname !== "/sitemap.xml") return null;

  const renderer = (createSitemapRenderer as CreateSitemapRenderer)();

  return new Response(await renderer.renderToReadableStream(request.signal), {
    status: renderer.statusCode,
    headers: { "content-type": renderer.contentType },
  });
}

Bun.serve({
  port: PORT,
  async fetch(request) {
    try {
      return (
        (await serveFile(request)) ??
        (await renderSitemap(request)) ??
        (await (page as Page)(request, html))
      );
    } catch (error) {
      console.error(error);

      return new Response("Internal server error", { status: 500 });
    }
  },
});

console.log(`Bun preview server on http://localhost:${PORT}/`);
