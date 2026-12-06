/**
 * The development server: Vite serves the client modules with hot reload,
 * and every page is rendered on the server from the source, reloaded on each
 * request. Each step in `fetch` answers the request or passes it on; the
 * preview server runs the same steps over the build.
 *
 * The graph runs in its own process (`graph.ts`, started by `withGraph.ts`);
 * this server neither mounts nor proxies `/graphql`.
 */
import { resolvePort, viteFetchMiddleware } from "@canonical/react-ssr/server";
import { createServer as createViteServer } from "vite";
import { resolveGraphqlUrl } from "#graphql-endpoint";
import readOrigin from "./readOrigin.js";
import {
  answerFailure,
  answerSitemap,
  rejectMalformedPath,
  rejectUnreadableUrl,
} from "./steps.js";

const vite = await createViteServer({
  server: { middlewareMode: true },
  appType: "custom",
});
const handleAsset = viteFetchMiddleware(vite);

async function renderSitemap(request: Request): Promise<Response | null> {
  const { default: render } = await vite.ssrLoadModule(
    "/src/sitemap/renderer.ts",
  );

  return answerSitemap(request, origin, render);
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

const port = resolvePort(undefined, process.env.PORT);
// The site's own origin, checked here at start; set ORIGIN to the public
// origin (`https://…`) when deployed.
const origin = readOrigin(process.env.ORIGIN, port);

Bun.serve({
  port,
  async fetch(request) {
    try {
      return (
        rejectUnreadableUrl(request) ??
        rejectMalformedPath(request) ??
        (await handleAsset(request)) ??
        (await renderSitemap(request)) ??
        (await renderPage(request))
      );
    } catch (error) {
      return answerFailure(request, error, (failure) => {
        vite.ssrFixStacktrace(failure as Error);
        console.error(failure);
      });
    }
  },
});

console.log(`Bun dev server on http://localhost:${port}/`);
console.log(`  graph endpoint: ${resolveGraphqlUrl()}`);
