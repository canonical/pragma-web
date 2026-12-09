/**
 * The catalog `warm` reads EVERY page before the server renders: the
 * first page through the page's query, each next one through the list's
 * pagination query, until the connection has no next page — so the tier
 * filter never runs over a partial catalog. A complete store costs nothing.
 */

import type { NavigationContext } from "@canonical/router-core";
import type { FetchFunction, GraphQLResponse } from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import { createTestEnvironment } from "#testing";
import catalogRecords from "./__fixtures__/catalogRecords.js";
import completeCatalogRecords from "./__fixtures__/completeCatalogRecords.js";
import { CATALOG_PAGE_SIZE, warmComponentsCatalog } from "./catalogQuery.js";

const pageInfoId = "client:root:__CatalogList_components_connection:pageInfo";

const lastPage = {
  data: {
    components: {
      edges: [
        {
          node: {
            __typename: "Component",
            tier: { name: "Global", uri: "ds:global" },
            uri: "ds:global.component.tooltip",
            _meta: { curie: "ds:global.component.tooltip" },
            name: "Tooltip",
            subcomponents: { edges: [] },
            specializedBies: { edges: [] },
            inheritsFroms: { edges: [] },
          },
          cursor: "page-two-end",
        },
      ],
      pageInfo: { endCursor: "page-two-end", hasNextPage: false },
    },
  },
} as unknown as GraphQLResponse;

const navigation = (
  environment: ReturnType<typeof createTestEnvironment>,
): NavigationContext =>
  ({
    context: { environment },
    signal: new AbortController().signal,
  }) as unknown as NavigationContext;

describe("warmComponentsCatalog", () => {
  it("reads the next page into the connection until there is none", async () => {
    const fetchFn = vi.fn(() => Promise.resolve(lastPage)) as ReturnType<
      typeof vi.fn
    > &
      FetchFunction;
    const environment = createTestEnvironment({
      records: catalogRecords,
      fetchFn,
    });

    await warmComponentsCatalog({}, {}, navigation(environment));

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [request, variables] = fetchFn.mock.calls.at(0) as [
      { name: string },
      Record<string, unknown>,
    ];
    expect(request.name).toBe("CatalogListPaginationQuery");
    expect(variables.count).toBe(CATALOG_PAGE_SIZE);
    const source = environment.getStore().getSource();
    expect(source.get(pageInfoId)?.hasNextPage).toBe(false);
    expect(source.get("ds:global.component.tooltip")?.name).toBe("Tooltip");
  });

  it("does nothing for a store that already holds the whole catalog", async () => {
    const fetchFn = vi.fn(() => new Promise<never>(() => {})) as ReturnType<
      typeof vi.fn
    > &
      FetchFunction;
    const environment = createTestEnvironment({
      records: completeCatalogRecords,
      fetchFn,
    });

    await warmComponentsCatalog({}, {}, navigation(environment));

    expect(fetchFn).not.toHaveBeenCalled();
  });
});
