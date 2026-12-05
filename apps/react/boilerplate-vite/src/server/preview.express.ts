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

const render = renderBuiltPage as typeof import("./renderPage.js").default;
const renderSitemap =
  renderBuiltSitemap as typeof import("../sitemap/renderSitemap.js").default;
const htmlString = await readFile("dist/client/index.html", "utf-8");
const port = resolvePort(undefined, process.env.PORT);
const app = express();

// Any real file under `dist/client`; other paths fall through to the steps.
app.use(express.static("dist/client", { index: false }));
app.use(async (req, res, next) => {
  try {
    const request = toFetchRequest(req, res);

    await sendFetchResponse(
      res,
      (await respondToPreferenceForm(request)) ??
        (await renderSitemap(request)) ??
        (await render(request, htmlString)),
    );
  } catch (error) {
    next(error);
  }
});
// The last step: an error answers 500 with no stack trace in the page.
app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(error);
    res.status(500).type("text/plain").send("Internal server error");
  },
);

app.listen(port, () => {
  console.log(`Express preview server on http://localhost:${port}/`);
});
