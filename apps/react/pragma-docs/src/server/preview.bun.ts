/**
 * The preview server: serves the production build as a deployment would,
 * after `build:client` and `build:server`, with React in production mode
 * (the `preview:bun` script sets NODE_ENV). Each step in `fetch` answers the
 * request or passes it on; they are the development server's steps over the
 * build.
 */
import {
  parseStaticPair,
  resolvePort,
  resolveStaticFile,
} from "@canonical/react-ssr/server";
// @ts-expect-error — importing a build artifact with no declarations
import builtPage from "../../dist/server/page.js";
// @ts-expect-error — importing a build artifact with no declarations
import builtSitemap from "../../dist/server/sitemap.js";
import readOrigin from "./readOrigin.js";
import {
  answerFailure,
  answerSitemap,
  rejectMalformedPath,
  rejectUnreadableUrl,
} from "./steps.js";

const page: typeof import("./page.js").default = builtPage;
const createSitemapRenderer: typeof import("../sitemap/renderer.js").default =
  builtSitemap;
const html = await Bun.file("dist/client/index.html").text();
const staticMount = parseStaticPair(":dist/client");

/** Serve a file from `dist/client`, or pass the request on. */
async function handleStaticFile(request: Request): Promise<Response | null> {
  const filePath = resolveStaticFile(
    new URL(request.url).pathname,
    staticMount,
  );
  const file = filePath ? Bun.file(filePath) : null;

  return file && (await file.exists()) ? new Response(file) : null;
}

const port = resolvePort(undefined, process.env.PORT);
const origin = readOrigin(process.env.ORIGIN, port);

Bun.serve({
  port,
  async fetch(request) {
    try {
      return (
        rejectUnreadableUrl(request) ??
        rejectMalformedPath(request) ??
        (await handleStaticFile(request)) ??
        (await answerSitemap(request, origin, createSitemapRenderer)) ??
        (await page(request, html))
      );
    } catch (error) {
      return answerFailure(request, error, console.error);
    }
  },
});

console.log(`Bun preview server on http://localhost:${port}/`);
