/**
 * The preview server: serves the production build as a deployment would,
 * after `build:client` and `build:server`. Each step in `fetch` answers the
 * request or passes it on.
 */
import {
  parseStaticPair,
  resolvePort,
  resolveStaticFile,
} from "@canonical/react-ssr/server";
// The compiled server modules (from `build:server`), which carry no
// declarations; each default export matches its source module's.
// @ts-expect-error — a build artifact with no declarations
import renderBuiltPage from "../../dist/server/renderPage.js";
// @ts-expect-error — a build artifact with no declarations
import renderBuiltSitemap from "../../dist/server/renderSitemap.js";
import { respondToPreferenceForm } from "./handlePreferenceForm.js";

const render = renderBuiltPage as typeof import("./renderPage.js").default;
const renderSitemap =
  renderBuiltSitemap as typeof import("../sitemap/renderSitemap.js").default;
const htmlString = await Bun.file("dist/client/index.html").text();
const staticMount = parseStaticPair(":dist/client");

/** Serve a file from `dist/client`, or resolve `null`. */
async function handleStaticFile(request: Request): Promise<Response | null> {
  const filePath = resolveStaticFile(
    new URL(request.url).pathname,
    staticMount,
  );
  const file = filePath ? Bun.file(filePath) : null;

  return file && (await file.exists()) ? new Response(file) : null;
}

const port = resolvePort(undefined, process.env.PORT);

Bun.serve({
  port,
  async fetch(request) {
    try {
      return (
        (await handleStaticFile(request)) ??
        (await respondToPreferenceForm(request)) ??
        (await renderSitemap(request)) ??
        (await render(request, htmlString))
      );
    } catch (error) {
      console.error(error);

      return new Response("Internal server error", { status: 500 });
    }
  },
});

console.log(`Bun preview server on http://localhost:${port}/`);
