/**
 * The preview server on Node and Express: serves the production build as a
 * deployment would, after `build:client` and `build:server`. The steps are
 * the Bun preview server's, in the same order; each answers the request or
 * passes it on.
 */
import { readFile } from "node:fs/promises";
import {
  resolvePort,
  sendFetchResponse,
  toFetchRequest,
} from "@canonical/react-ssr/server";
import express from "express";
// The compiled server modules (from `build:server`), which carry no
// declarations; each default export matches its source module's.
// @ts-expect-error — a build artifact with no declarations
import renderBuiltPage from "../../dist/server/renderPage.js";
// @ts-expect-error — a build artifact with no declarations
import renderBuiltSitemap from "../../dist/server/renderSitemap.js";
import { respondToPreferenceForm } from "./handlePreferenceForm.js";
import isClientAbort from "./isClientAbort.js";
import readOrigin from "./readOrigin.js";

const render = renderBuiltPage as typeof import("./renderPage.js").default;
const renderSitemap =
  renderBuiltSitemap as typeof import("../sitemap/renderSitemap.js").default;
const htmlString = await readFile("dist/client/index.html", "utf-8");
const port = resolvePort(undefined, process.env.PORT);
// The site's own origin, checked here at start. Same-origin decisions and
// `Secure` cookies rest on it, never on the request's `Host`; set ORIGIN to
// the public origin (`https://…`) when deployed.
const origin = readOrigin(process.env.ORIGIN, port);
const app = express();

// Any real file under `dist/client`; other paths fall through to the steps.
app.use(express.static("dist/client", { index: false }));
app.use(async (req, res, next) => {
  let request: Request | undefined;

  try {
    request = toFetchRequest(req, res, origin);

    await sendFetchResponse(
      res,
      (await respondToPreferenceForm(request, origin)) ??
        (await renderSitemap(request, origin)) ??
        (await render(request, htmlString)),
    );
  } catch (error) {
    // The client went away mid-render: nobody is left to answer or to tell.
    if (isClientAbort(request, error)) return;

    next(error);
  }
});
// The last step. A request target that is not a path is the client's error;
// anything else answers 500 with no stack trace in the page.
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
  console.log(`Express preview server on http://localhost:${port}/`);
});
