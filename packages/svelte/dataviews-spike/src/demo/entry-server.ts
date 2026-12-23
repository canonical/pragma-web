import {
  createArraySource,
  createDataViewsProvider,
  createLoadedSource,
  createRequestNavigation,
  decodeQuery,
  type LoadedAnswer,
} from "@canonical/dataviews-core";
import { render } from "svelte/server";
import App from "./App.svelte";
import records from "./blocks.json" with { type: "json" };
import { type Block, blocks } from "./collection.js";

// Module scope holds the records and the source over them, never a provider:
// the source keeps the last slice it ran as a cache, and no request's state.
const source = createArraySource({
  collection: blocks,
  rows: records as unknown as readonly Block[],
  searchFields: ["name", "summary"],
});

/** One page of blocks for an address, as the server's own query answers it. */
export const readPage = (
  params: URLSearchParams,
): Extract<LoadedAnswer<Block>, { readonly page: unknown }> => {
  const { slice, window } = decodeQuery({
    schema: blocks.schema,
    params,
    capabilities: source.capabilities,
  });
  const delivery = source.readDelivery({
    slice,
    window,
    requestId: "page",
    facets: ["kind", "tier"],
    refresh: false,
  });
  if (delivery?.status !== "succeeded") {
    throw new Error("the array source always answers");
  }
  return { query: { slice, window }, page: delivery.page };
};

/** Render one request: a provider of its own, dropped when it returns. */
export const renderPage = (href: string) => {
  const { capabilities } = source;
  const url = new URL(href, "http://localhost");
  const loaded = readPage(url.searchParams);
  const provider = createDataViewsProvider({
    collection: blocks,
    source: createLoadedSource({ capabilities, loaded }),
    navigation: createRequestNavigation({ url }),
    facets: ["kind", "tier"],
  });
  const { head, body } = render(App, { props: { provider } });
  return { head, body, handoff: { capabilities, loaded } };
};
