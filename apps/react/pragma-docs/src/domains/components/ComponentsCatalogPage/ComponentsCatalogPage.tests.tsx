/**
 * The catalog's warm-store proof: a complete capture renders the filter and
 * the entries WITHOUT the network being consulted — with teeth, because
 * the same render against an empty store does hit the network. And a
 * capture that still has a next page never shows a partial, filterable
 * list: it says it is loading and reads the next page on its own.
 */

import { render, screen, within } from "@testing-library/react";
import type { FetchFunction, GraphQLResponse } from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import {
  catalogPage,
  HARNESS_TEST_TIMEOUT_MS,
} from "../__fixtures__/catalogPageHarness.js";
import catalogRecords from "../__fixtures__/catalogRecords.js";
import completeCatalogRecords from "../__fixtures__/completeCatalogRecords.js";
import { CATALOG_PAGE_SIZE } from "../catalogQuery.js";

/** A fetch spy that never settles: any call means "the network was hit". */
const createFetchSpy = () =>
  vi.fn(() => new Promise<never>(() => {})) as ReturnType<typeof vi.fn> &
    FetchFunction;

/**
 * Page 1's captured `endCursor`, read straight off the fixture's connection
 * handle pageInfo so the dispatch assertion below tracks any recapture.
 */
const pageOneEndCursor = (() => {
  const pageInfo = (catalogRecords as unknown as Record<string, unknown>)[
    "client:root:__CatalogList_components_connection:pageInfo"
  ] as { endCursor?: unknown } | undefined;
  const endCursor = pageInfo?.endCursor;
  if (typeof endCursor !== "string") {
    throw new Error("catalogRecords fixture lost its page-1 endCursor");
  }
  return endCursor;
})();

/**
 * A minimal valid page 2 for `CatalogListPaginationQuery` — the wire shape
 * (data.components.edges[].node + cursor, pageInfo) mirrors the live
 * capture recipe in the fixture header; node fields match the operation's
 * selections. One shown tier (Global) and one left out (Apps/Workplace),
 * `hasNextPage: false` so the list settles.
 */
const pageTwoResponse = {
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
            inheritsFroms: { edges: [] },
          },
          cursor: "ZHM6Z2xvYmFsLmNvbXBvbmVudC50b29sdGlw",
        },
        {
          node: {
            __typename: "Component",
            tier: {
              name: "Apps/Workplace",
              uri: "ds:apps_workplace",
            },
            uri: "ds:apps_workplace.component.theme_switcher",
            _meta: {
              curie: "ds:apps_workplace.component.theme_switcher",
            },
            name: "ThemeSwitcher",
            subcomponents: { edges: [] },
            inheritsFroms: { edges: [] },
          },
          cursor: pageOneEndCursor,
        },
      ],
      pageInfo: { endCursor: pageOneEndCursor, hasNextPage: false },
    },
  },
} as unknown as GraphQLResponse;

describe("ComponentsCatalogPage against a warm store", () => {
  it(
    "renders the filter and the shown tiers' entries, no fetch",
    () => {
      const fetchFn = createFetchSpy();
      render(catalogPage(completeCatalogRecords, fetchFn));

      // The lens title stays in the outline (visually hidden by CSS).
      expect(
        screen.getByRole("heading", { level: 1, name: "Components" }),
      ).toBeInTheDocument();
      // The chips filter, in the allow-list's order, all selected.
      const filter = screen.getByRole("group", { name: "Filter by tier" });
      const chips = within(filter)
        .getAllByRole("button")
        .filter((button) => button.hasAttribute("aria-pressed"));
      expect(chips.map((chip) => chip.textContent)).toEqual([
        "Global",
        "Apps",
        "Global/DataViews",
        "Sites",
        "Sites/WebComponentsPrototype",
      ]);
      // Entries in group order (Actions, Content and text, Layout and
      // containers); Apps/LXD is not a catalog tier.
      expect(
        screen
          .getAllByRole("heading", { level: 3 })
          .map((heading) => heading.textContent),
      ).toEqual(["Button", "Quote", "Accordion", "Card", "BlogCard", "Rule"]);
      expect(
        screen.queryByRole("link", { name: "BackLink" }),
      ).not.toBeInTheDocument();
      // The entry link round-trips the D31 address (encoded URI segment).
      expect(
        screen.getByRole("link", { name: "Accordion" }).getAttribute("href"),
      ).toBe("/components/ds%3Aglobal.component.accordion");
      // No tier headings, no jump links, no Load more.
      expect(
        screen.queryByRole("navigation", { name: "Tiers" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Load more" }),
      ).not.toBeInTheDocument();
      expect(fetchFn).not.toHaveBeenCalled();
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "has teeth: the same render against an empty store hits the network",
    () => {
      const fetchFn = createFetchSpy();
      render(catalogPage(undefined, fetchFn));

      expect(screen.getByText("Loading the catalog…")).toBeInTheDocument();
      // The static marker still stands while the interior suspends.
      expect(
        screen.getByRole("heading", { level: 1, name: "Components" }),
      ).toBeInTheDocument();
      expect(fetchFn).toHaveBeenCalledTimes(1);
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "never filters a partial catalog: it loads the next page, then settles",
    async () => {
      const fetchFn = vi.fn(() =>
        Promise.resolve(pageTwoResponse),
      ) as ReturnType<typeof vi.fn> & FetchFunction;
      render(catalogPage(catalogRecords, fetchFn));

      // The first page alone is not shown, and no filter is offered.
      expect(screen.getByRole("status")).toHaveTextContent(
        "Loading the catalog…",
      );
      expect(
        screen.queryByRole("group", { name: "Filter by tier" }),
      ).not.toBeInTheDocument();

      // Exactly one dispatch: the generated pagination query, resuming from
      // the fixture's captured endCursor.
      expect(fetchFn).toHaveBeenCalledTimes(1);
      const [requestParams, variables] = fetchFn.mock.calls.at(0) as [
        { name: string },
        Record<string, unknown>,
      ];
      expect(requestParams.name).toBe("CatalogListPaginationQuery");
      expect(variables).toEqual({
        count: CATALOG_PAGE_SIZE,
        cursor: pageOneEndCursor,
      });

      // Settled: page 2's Global entry joins page 1's; its Apps/Workplace
      // entry is outside the catalog's tiers.
      expect(
        await screen.findByRole("link", { name: "Tooltip" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Accordion" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: "ThemeSwitcher" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("group", { name: "Filter by tier" }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Load more" }),
      ).not.toBeInTheDocument();
      expect(fetchFn).toHaveBeenCalledTimes(1);
    },
    HARNESS_TEST_TIMEOUT_MS,
  );
});
