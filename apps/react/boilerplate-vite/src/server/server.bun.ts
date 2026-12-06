/**
 * The development server: Vite serves the client modules with hot reload,
 * and every page is rendered on the server from the source, reloaded on each
 * request. Each step in `fetch` answers the request or passes it on.
 */
import { resolvePort, viteFetchMiddleware } from "@canonical/react-ssr/server";
import { createServer as createViteServer } from "vite";
import { respondToPreferenceForm } from "./handlePreferenceForm.js";
import isClientAbort from "./isClientAbort.js";
import readOrigin from "./readOrigin.js";

const vite = await createViteServer({
  server: { middlewareMode: true },
  appType: "custom",
});
const handleAsset = viteFetchMiddleware(vite);

async function renderSitemap(request: Request): Promise<Response | null> {
  const { default: render } = await vite.ssrLoadModule(
    "/src/sitemap/renderSitemap.ts",
  );

  return render(request, origin);
}

async function renderPage(request: Request): Promise<Response> {
  const { pathname, search } = new URL(request.url);
  const htmlString = await vite.transformIndexHtml(
    pathname + search,
    await Bun.file("index.html").text(),
  );
  const { default: render } = await vite.ssrLoadModule(
    "/src/server/renderPage.tsx",
  );

  return render(request, htmlString);
}

/** Answer 400 to a request whose URL cannot be read (an invalid `Host`). */
function rejectUnreadableUrl(request: Request): Response | null {
  return URL.canParse(request.url)
    ? null
    : new Response("Bad request", { status: 400 });
}

const port = resolvePort(undefined, process.env.PORT);
// The site's own origin, checked here at start. Same-origin decisions and
// `Secure` cookies rest on it, never on the request's `Host`; set ORIGIN to
// the public origin (`https://…`) when deployed.
const origin = readOrigin(process.env.ORIGIN, port);

Bun.serve({
  port,
  async fetch(request) {
    try {
      return (
        rejectUnreadableUrl(request) ??
        (await handleAsset(request)) ??
        (await respondToPreferenceForm(request, origin)) ??
        (await renderSitemap(request)) ??
        (await renderPage(request))
      );
    } catch (error) {
      // The client went away mid-render: nobody is left to answer or to
      // tell. The response is discarded with the connection.
      if (isClientAbort(request, error)) return new Response(null);

      // Vite decodes asset paths first: malformed percent-encoding is the
      // client's error.
      if (error instanceof URIError) {
        return new Response("Bad request", { status: 400 });
      }

      vite.ssrFixStacktrace(error as Error);
      console.error(error);

      return new Response("Internal server error", { status: 500 });
    }
  },
});

console.log(`Bun dev server on http://localhost:${port}/`);
