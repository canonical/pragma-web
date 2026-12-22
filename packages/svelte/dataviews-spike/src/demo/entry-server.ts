import {
  createArraySource,
  createDataViewsProvider,
  createMemoryLocation,
  decodeQuery,
  type SourcePage,
} from "@canonical/dataviews-core";
import { render } from "svelte/server";
import App from "./App.svelte";
import records from "./blocks.json" with { type: "json" };
import { type Block, blocks } from "./collection.js";
import type { Handoff } from "./createPageSource.js";

// Module scope holds the records and the source over them, never a provider:
// the source keeps the last slice it ran as a cache, and no request's state.
const source = createArraySource({
  collection: blocks,
  rows: records as unknown as readonly Block[],
  searchFields: ["name", "summary"],
});

/** One page of blocks, as the API and the page render both answer it. */
export const readPage = (params: URLSearchParams): SourcePage<Block> => {
  const { slice, window } = decodeQuery({
    schema: blocks.schema,
    params,
    capabilities: source.capabilities,
  });
  const delivery = source.readDelivery?.({
    slice,
    window,
    requestId: "page",
    facets: ["kind", "tier"],
  });
  if (delivery?.status !== "succeeded") {
    throw new Error("the array source always answers");
  }
  return delivery.page;
};

/** Render one request: a provider of its own, dropped when it returns. */
export const renderPage = (
  href: string,
  control: "checkboxes" | "field",
): {
  readonly head: string;
  readonly body: string;
  readonly handoff: Handoff;
} => {
  const provider = createDataViewsProvider({
    collection: blocks,
    source,
    location: createMemoryLocation({ href }),
    facets: ["kind", "tier"],
  });
  provider.refresh();
  const { head, body } = render(App, { props: { provider, control } });
  const snapshot = provider.readSnapshot();
  return {
    head,
    body,
    handoff: {
      snapshot,
      capabilities: source.capabilities,
      page: readPage(new URLSearchParams(snapshot.query)),
    },
  };
};
