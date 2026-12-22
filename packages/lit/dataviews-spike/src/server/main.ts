import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { LitElementRenderer, render } from "@lit-labs/ssr";
import { collectResult } from "@lit-labs/ssr/lib/render-result.js";
import {
  createArraySource,
  createDataViewsProvider,
  createMemoryLocation,
  decodeQuery,
} from "@canonical/dataviews-core";
import "../lib/index.js";
import "../lib/OneRoot/OneRoot.js";
import records from "../../data/cves.json" with { type: "json" };
import { spellQuery } from "../app/createHeldSource.js";
import { type Cve, cves, DEFAULT_SORT } from "../app/cves.js";
import { ROUTES, renderRoute } from "../app/page.js";
import labPages from "../lab/pages.js";

// Context is an event sent on connection, and the server connects nothing
// unless told to. Configuration, not state: nothing here is per request.
LitElementRenderer.renderOptions.push((element) =>
  /^(ds|lab)-/.test(element.localName) ? { connectedCallback: true } : undefined,
);

const source = createArraySource<typeof cves.schema.fields, Cve>({
  collection: cves,
  rows: records as readonly Cve[],
  defaultSort: DEFAULT_SORT,
});

export const counts = { api: 0 };

/** One request's page: its own provider, over the request's address. */
export async function renderPage(url: URL): Promise<string | null> {
  const route = ROUTES[url.pathname];
  if (route === undefined) {
    return null;
  }
  const provider = createDataViewsProvider({
    collection: cves,
    source,
    location: createMemoryLocation({ href: url.pathname + url.search }),
  });
  provider.refresh();
  const { slice, window, result } = provider.state.get();
  const handoff = {
    snapshot: provider.readSnapshot(),
    held: {
      query: spellQuery({ slice, window }),
      page: {
        rows: result.rows,
        groups: null,
        counts: result.counts,
        facets: result.facets,
        more: result.more,
        cursors: result.cursors,
      },
    },
  };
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
  readFileSync(
    fileURLToPath(new URL(`../client/${name}`, import.meta.url)),
  );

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
    const { slice, window } = decodeQuery({
      schema: cves.schema,
      params: url.searchParams,
      capabilities: source.capabilities,
    });
    const delivery = source.readDelivery?.({
      requestId: "api",
      slice,
      window,
      facets: [],
    });
    answer(
      200,
      "application/json",
      JSON.stringify(
        delivery?.status === "succeeded" ? delivery.page : null,
      ),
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
        `<!DOCTYPE html><html lang="en"><title>Lab</title><body>${drawn}<script type="module" src="/lab.js"></script></body></html>`,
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
