/**
 * The development server on Node and Express: Vite serves the client modules
 * with hot reload, and every page is rendered on the server from the source,
 * reloaded on each request. The steps are the Bun server's, in the same
 * order; each answers the request or passes it on.
 */
import { readFile } from "node:fs/promises";
import {
  resolvePort,
  sendFetchResponse,
  toFetchRequest,
} from "@canonical/react-ssr/server";
import express from "express";
import { createServer as createViteServer } from "vite";
import { respondToPreferenceForm } from "./handlePreferenceForm.js";
import isClientAbort from "./isClientAbort.js";
import readOrigin from "./readOrigin.js";

const vite = await createViteServer({
  server: { middlewareMode: true },
  appType: "custom",
});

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
    await readFile("index.html", "utf-8"),
  );
  const { default: render } = await vite.ssrLoadModule(
    "/src/server/renderPage.tsx",
  );

  return render(request, htmlString);
}

const port = resolvePort(undefined, process.env.PORT);
// The site's own origin, checked here at start. Same-origin decisions and
// `Secure` cookies rest on it, never on the request's `Host`; set ORIGIN to
// the public origin (`https://…`) when deployed.
const origin = readOrigin(process.env.ORIGIN, port);
const app = express();

app.use(vite.middlewares);
app.use(async (req, res, next) => {
  let request: Request | undefined;

  try {
    request = toFetchRequest(req, res, origin);

    await sendFetchResponse(
      res,
      (await respondToPreferenceForm(request, origin)) ??
        (await renderSitemap(request)) ??
        (await renderPage(request)),
    );
  } catch (error) {
    // The client went away mid-render: nobody is left to answer or to tell.
    if (isClientAbort(request, error)) return;

    vite.ssrFixStacktrace(error as Error);
    next(error);
  }
});

// The last step. Vite decodes asset paths first, so malformed
// percent-encoding is the client's error; anything else answers 500.
app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    // A body that failed mid-stream: the status is sent, end the connection.
    if (res.headersSent) {
      res.destroy();
      return;
    }

    if (error instanceof URIError) {
      res.status(400).type("text/plain").send("Bad request");
      return;
    }

    console.error(error);
    res.status(500).type("text/plain").send("Internal server error");
  },
);

app.listen(port, () => {
  console.log(`Express dev server on http://localhost:${port}/`);
});
