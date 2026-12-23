import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import {
  createArraySource,
  createDataViewsProvider,
  createLoadedSource,
  createSavedViews,
  createRequestNavigation,
  decodeQuery,
  type LoadedAnswer,
} from "@canonical/dataviews-core";
import { render } from "@lit-labs/ssr";
import { collectResult } from "@lit-labs/ssr/lib/render-result.js";
import "../lib/index.js";
import "../lib/OneRoot/OneRoot.js";
import records from "../../data/cves.json" with { type: "json" };
import { type Cve, capabilities, cves, DEFAULT_SORT } from "../app/cves.js";
import { ROUTES, renderRoute } from "../app/page.js";
import { createViewStore } from "../app/views.js";
import labPages from "../lab/pages.js";
import connectDataViews from "../lib/server.js";

connectDataViews();

const source = createArraySource<typeof cves.schema.fields, Cve>({
  collection: cves,
  rows: records as readonly Cve[],
  defaultSort: DEFAULT_SORT,
});

export const counts = { api: 0 };

/** The rows an address asks for, as a page's loader or the endpoint reads them. */
const load = (params: URLSearchParams): LoadedAnswer<Cve> => {
  const { slice, window } = decodeQuery({
    schema: cves.schema,
    params,
    capabilities,
  });
  const query = { slice, window };
  if (params.has("fail")) {
    return { query, failure: "the list is down" };
  }
  const delivery = source.readDelivery({
    requestId: "load",
    slice,
    window,
    facets: [],
    refresh: false,
  });
  return delivery?.status === "succeeded"
    ? { query, page: delivery.page }
    : { query, failure: "the rows could not be read" };
};

// A view store opens a channel to other tabs as it is made, which would keep
// the process: closed at once, since a server never reads it.
const store = createViewStore();
store.dispose();
const views = createSavedViews(store);

/** One request's page: its own provider, over the request's address. */
export async function renderPage(url: URL): Promise<string | null> {
  const route = ROUTES[url.pathname];
  if (route === undefined) {
    return null;
  }
  const loaded = load(url.searchParams);
  const provider = createDataViewsProvider({
    collection: cves,
    source: createLoadedSource({ loaded, capabilities }),
    navigation: createRequestNavigation({ url }),
    views,
  });
  provider.refresh();
  const handoff = { initialState: provider.store.readSnapshot(), loaded };
  const body = await collectResult(render(renderRoute(route, provider)));
  const json = JSON.stringify(handoff).replaceAll("<", "\\u003c");
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>CVEs</title></head>
<body>${body}
<script type="application/json" id="dataviews-state">${json}</script>
<script type="module" src="/client.js"></script>
</body>
</html>`;
}

const client = (name: string): Buffer =>
  readFileSync(fileURLToPath(new URL(`../client/${name}`, import.meta.url)));

export const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  const answer = (status: number, type: string, body: string | Buffer) => {
    response.writeHead(status, { "content-type": type }).end(body);
  };
  if (/^\/[\w-]+\.js$/.test(url.pathname)) {
    answer(200, "text/javascript", client(url.pathname.slice(1)));
    return;
  }
  if (url.pathname === "/api/cves") {
    counts.api += 1;
    const loaded = load(url.searchParams);
    answer(
      "page" in loaded ? 200 : 500,
      "application/json",
      JSON.stringify("page" in loaded ? loaded.page : loaded.failure),
    );
    return;
  }
  const lab = labPages[url.pathname];
  if (lab !== undefined) {
    const body = typeof lab === "string" ? lab : collectResult(render(lab()));
    Promise.resolve(body).then((drawn) =>
      answer(
        200,
        "text/html; charset=utf-8",
        `<!DOCTYPE html><html lang="en"><title>Lab</title><body>${drawn}<script type="module" src="/${url.pathname.split("/")[1]}.js"></script></body></html>`,
      ),
    );
    return;
  }
  renderPage(url)
    .then((page) =>
      page === null
        ? answer(404, "text/plain", "Not found")
        : answer(200, "text/html; charset=utf-8", page),
    )
    .catch((error: unknown) => {
      console.error(error);
      answer(500, "text/plain", String(error));
    });
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(Number(process.env.PORT ?? 4180), () => {
    console.log("listening", server.address());
  });
}
