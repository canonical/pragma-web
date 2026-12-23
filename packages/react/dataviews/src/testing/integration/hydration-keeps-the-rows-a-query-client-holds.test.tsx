/**
 * A page rendered on a server over TanStack Query keeps its rows as it
 * hydrates. The server loads the page of the URL's query into its client
 * under the key the source reads, renders, and hands the client's cache over
 * as JSON; the browser's source holds the page from there, so the hydration
 * finds the markup it would have rendered. Whether the browser then fetches
 * is the query client's own question, by the age it lets a page have.
 */

import {
  createArraySource,
  createDataViewsProvider,
  createQuerySource,
  decodeQuery,
  type SourceRequest,
  spellQueryKey,
} from "@canonical/dataviews-core";
import {
  createRecordingNavigation,
  machines,
} from "@canonical/dataviews-core/testing";
import {
  dehydrate,
  hydrate,
  QueryClient,
  QueryObserver,
} from "@tanstack/query-core";
import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import {
  buildFleet,
  MachineComposition,
  SERVER_RENDER_HREF,
} from "../../../testing/index.js";

/** Where the application keeps its machines in the query client. */
const MACHINES_KEY = ["machines"];

const fleet = createArraySource({
  rows: buildFleet(130),
  collection: machines,
  searchFields: ["name"],
});

/** The page a request asks for, as an endpoint over the fleet answers it. */
const fetchMachines = async (request: SourceRequest) => {
  const delivery = fleet.readDelivery(request);
  if (delivery?.status !== "succeeded") {
    throw new Error("the fleet answers every request");
  }
  return delivery.page;
};

/** A query client letting a page grow so old before it is fetched again. */
const createClient = (staleTime: number) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime } },
  });
  onTestFinished(() => client.clear());
  return client;
};

/** One side's provider, over its own query client and the request's URL. */
const createSide = (client: QueryClient) => {
  const fetchPage = vi.fn(fetchMachines);
  const provider = createDataViewsProvider({
    collection: machines,
    source: createQuerySource({
      capabilities: fleet.capabilities,
      queryKey: MACHINES_KEY,
      fetchPage,
      createObserver: (options) => new QueryObserver(client, options),
    }),
    navigation: createRecordingNavigation({ href: SERVER_RENDER_HREF })
      .navigation,
  });
  return { fetchPage, provider };
};

/** What a server does for one request: load, render, hand the cache over. */
const renderOnServer = async () => {
  const client = createClient(Number.POSITIVE_INFINITY);
  const { slice, window } = decodeQuery({
    schema: machines.schema,
    params: new URL(SERVER_RENDER_HREF, "https://example.test").searchParams,
    capabilities: fleet.capabilities,
  });
  const query = { slice, window };
  await client.prefetchQuery({
    queryKey: [...MACHINES_KEY, spellQueryKey(query), []],
    queryFn: () =>
      fetchMachines({
        requestId: "server",
        ...query,
        facets: [],
        refresh: false,
      }),
  });
  const { fetchPage, provider } = createSide(client);
  const markup = renderToString(<MachineComposition provider={provider} />);
  // Rendered from what the server loaded, asking for nothing itself.
  expect(fetchPage).not.toHaveBeenCalled();
  return { markup, handoff: JSON.stringify(dehydrate(client)) };
};

/** The machine names a node's text carries, in document order. */
const listHostNames = (node: Node): readonly string[] =>
  node.textContent?.match(/host-\d{3}/g) ?? [];

describe("hydrating a server render over a query client", () => {
  it.each([
    ["fetches nothing while the page is fresh", Number.POSITIVE_INFINITY, 0],
    ["fetches once behind the rows where the page is stale", 0, 1],
  ])(
    "keeps the rows the server drew, and %s",
    async (_what, staleTime, fetches) => {
      const errors = vi.spyOn(console, "error");
      onTestFinished(() => {
        errors.mockRestore();
      });
      const { markup, handoff } = await renderOnServer();
      const container = document.createElement("div");
      container.innerHTML = markup;
      document.body.append(container);
      onTestFinished(() => {
        container.remove();
      });
      const drawn = listHostNames(container);
      expect(drawn).toHaveLength(37);

      const client = createClient(staleTime);
      hydrate(client, JSON.parse(handoff));
      const { fetchPage, provider } = createSide(client);
      /** Every status the reader is shown, from the first client frame on. */
      const statuses = new Set<string>();
      const readStatus = () => {
        statuses.add(provider.store.result.state.get().outcome.status);
      };
      readStatus();
      onTestFinished(provider.store.result.state.subscribe(readStatus));
      const recoverable = vi.fn();
      const root = await act(async () =>
        hydrateRoot(container, <MachineComposition provider={provider} />, {
          onRecoverableError: recoverable,
        }),
      );
      onTestFinished(() => {
        act(() => {
          root.unmount();
        });
      });

      expect(recoverable).not.toHaveBeenCalled();
      expect(errors).not.toHaveBeenCalled();
      expect([...statuses]).toEqual(["ready"]);
      expect(listHostNames(container)).toEqual(drawn);
      expect(fetchPage).toHaveBeenCalledTimes(fetches);
    },
  );

  it("asks for the page once hydrated where the client was handed none", async () => {
    const { fetchPage, provider } = createSide(createClient(0));
    // Neither built nor rendered does it fetch: only on screen.
    const markup = renderToString(<MachineComposition provider={provider} />);
    expect(fetchPage).not.toHaveBeenCalled();
    const container = document.createElement("div");
    container.innerHTML = markup;
    document.body.append(container);
    const root = await act(async () =>
      hydrateRoot(container, <MachineComposition provider={provider} />),
    );
    onTestFinished(() => {
      act(() => {
        root.unmount();
      });
      container.remove();
    });
    expect(fetchPage).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => {
      expect(listHostNames(container)).toHaveLength(37);
    });
  });
});
