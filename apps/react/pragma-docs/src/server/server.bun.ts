/**
 * The development server: Vite serves the client modules with hot reload,
 * and every page is rendered on the server from the source, reloaded on each
 * request. Each step in `fetch` answers the request or passes it on.
 *
 * The graph runs in its own process (`graph.ts`, started by `withGraph.ts`);
 * this server neither mounts nor proxies `/graphql`.
 */
import * as process from "node:process";
import { viteFetchMiddleware } from "@canonical/react-ssr/server";
import { createServer as createViteServer } from "vite";
import { resolveGraphqlUrl } from "#graphql-endpoint";

const PORT = Number(process.env.PORT) || 5174;

const vite = await createViteServer({
  server: { middlewareMode: true },
  appType: "custom",
});
const handleAsset = viteFetchMiddleware(vite);

/** Answer 400 to a request whose path does not decode. */
function rejectMalformedPath(request: Request): Response | null {
  try {
    decodeURIComponent(new URL(request.url).pathname);
    return null;
  } catch {
    return new Response("Bad request", { status: 400 });
  }
}

async function renderSitemap(request: Request): Promise<Response | null> {
  if (new URL(request.url).pathname !== "/sitemap.xml") return null;

  const { default: createSitemapRenderer } = await vite.ssrLoadModule(
    "/src/sitemap/renderer.ts",
  );
  const renderer = createSitemapRenderer();

  return new Response(await renderer.renderToReadableStream(request.signal), {
    status: renderer.statusCode,
    headers: { "content-type": renderer.contentType },
  });
}

async function renderPage(request: Request): Promise<Response> {
  const { pathname, search } = new URL(request.url);
  const html = await vite.transformIndexHtml(
    pathname + search,
    await Bun.file("index.html").text(),
  );
  const { default: page } = await vite.ssrLoadModule("/src/server/page.tsx");

  return page(request, html);
}

Bun.serve({
  port: PORT,
  async fetch(request) {
    try {
      return (
        rejectMalformedPath(request) ??
        (await handleAsset(request)) ??
        (await renderSitemap(request)) ??
        (await renderPage(request))
      );
    } catch (error) {
      vite.ssrFixStacktrace(error as Error);
      console.error(error);

      return new Response("Internal server error", { status: 500 });
    }
  },
});

console.log(`Bun dev server on http://localhost:${PORT}/`);
console.log(`  graph endpoint: ${resolveGraphqlUrl()}`);
