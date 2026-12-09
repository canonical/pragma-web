/**
 * CatalogList's filter contract: only the tiers in `CATALOG_TIERS` are
 * shown (a schema-legal null tier is left out — proven with a synthetic
 * record map, because the live graph currently has zero null tiers); the
 * chips are a multi-select with "Select all" and "Clear selection" and an
 * honest empty state; the tabs are a single select read from the URL.
 * Storage keys mirror the capture exactly (`components(first:100)` + the
 * `@connection` handle) so the one page query stays fulfilled.
 */

import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { FetchFunction } from "relay-runtime";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import { describe, expect, it, vi } from "vitest";
import {
  catalogPage,
  HARNESS_TEST_TIMEOUT_MS,
} from "../__fixtures__/catalogPageHarness.js";
import completeCatalogRecords from "../__fixtures__/completeCatalogRecords.js";

const createFetchSpy = () =>
  vi.fn(() => new Promise<never>(() => {})) as ReturnType<typeof vi.fn> &
    FetchFunction;

/** One Global node and one null-tier node, connection keys as captured. */
const untieredRecords = {
  "client:root": {
    __id: "client:root",
    __typename: "__Root",
    "components(first:100)": {
      __ref: "client:root:components(first:100)",
    },
    __CatalogList_components_connection: {
      __ref: "client:root:__CatalogList_components_connection",
    },
  },
  "client:root:components(first:100)": {
    __id: "client:root:components(first:100)",
    __typename: "ComponentConnection",
    edges: {
      __refs: [
        "client:root:components(first:100):edges:0",
        "client:root:components(first:100):edges:1",
      ],
    },
    pageInfo: { __ref: "client:root:components(first:100):pageInfo" },
  },
  "client:root:components(first:100):edges:0": {
    __id: "client:root:components(first:100):edges:0",
    __typename: "ComponentEdge",
    node: { __ref: "ds:global.component.button" },
    cursor: "cursor-0",
  },
  "client:root:components(first:100):edges:1": {
    __id: "client:root:components(first:100):edges:1",
    __typename: "ComponentEdge",
    node: { __ref: "ds:limbo.component.orphan" },
    cursor: "cursor-1",
  },
  "client:root:components(first:100):pageInfo": {
    __id: "client:root:components(first:100):pageInfo",
    __typename: "PageInfo",
    endCursor: "cursor-1",
    hasNextPage: false,
  },
  "client:root:__CatalogList_components_connection": {
    __id: "client:root:__CatalogList_components_connection",
    __typename: "ComponentConnection",
    __connection_next_edge_index: 2,
    edges: {
      __refs: [
        "client:root:__CatalogList_components_connection:edges:0",
        "client:root:__CatalogList_components_connection:edges:1",
      ],
    },
    pageInfo: {
      __ref: "client:root:__CatalogList_components_connection:pageInfo",
    },
  },
  "client:root:__CatalogList_components_connection:edges:0": {
    __id: "client:root:__CatalogList_components_connection:edges:0",
    __typename: "ComponentEdge",
    node: { __ref: "ds:global.component.button" },
    cursor: "cursor-0",
  },
  "client:root:__CatalogList_components_connection:edges:1": {
    __id: "client:root:__CatalogList_components_connection:edges:1",
    __typename: "ComponentEdge",
    node: { __ref: "ds:limbo.component.orphan" },
    cursor: "cursor-1",
  },
  "client:root:__CatalogList_components_connection:pageInfo": {
    __id: "client:root:__CatalogList_components_connection:pageInfo",
    __typename: "PageInfo",
    endCursor: "cursor-1",
    hasNextPage: false,
    hasPreviousPage: false,
    startCursor: null,
  },
  "ds:global.component.button": {
    __id: "ds:global.component.button",
    __typename: "Component",
    name: "Button",
    uri: "ds:global.component.button",
    summary: "Buttons trigger actions.",
    tier: { __ref: "ds:global" },
    _meta: { __ref: "client:ds:global.component.button:_meta" },
  },
  "client:ds:global.component.button:_meta": {
    __id: "client:ds:global.component.button:_meta",
    __typename: "EntityMeta",
    curie: "ds:global.component.button",
  },
  "ds:limbo.component.orphan": {
    __id: "ds:limbo.component.orphan",
    __typename: "Component",
    name: "Orphan",
    uri: "ds:limbo.component.orphan",
    summary: null,
    tier: null,
    _meta: { __ref: "client:ds:limbo.component.orphan:_meta" },
  },
  "client:ds:limbo.component.orphan:_meta": {
    __id: "client:ds:limbo.component.orphan:_meta",
    __typename: "EntityMeta",
    curie: "ds:limbo.component.orphan",
  },
  "ds:global": {
    __id: "ds:global",
    __typename: "Tier",
    uri: "ds:global",
    name: "Global",
  },
} as unknown as RecordMap;

/** A zero-edge connection, storage keys as captured (both connection
 * records: raw field + @connection handle). */
const emptyRecords = {
  "client:root": {
    __id: "client:root",
    __typename: "__Root",
    "components(first:100)": {
      __ref: "client:root:components(first:100)",
    },
    __CatalogList_components_connection: {
      __ref: "client:root:__CatalogList_components_connection",
    },
  },
  "client:root:components(first:100)": {
    __id: "client:root:components(first:100)",
    __typename: "ComponentConnection",
    edges: { __refs: [] },
    pageInfo: { __ref: "client:root:components(first:100):pageInfo" },
  },
  "client:root:components(first:100):pageInfo": {
    __id: "client:root:components(first:100):pageInfo",
    __typename: "PageInfo",
    endCursor: null,
    hasNextPage: false,
  },
  "client:root:__CatalogList_components_connection": {
    __id: "client:root:__CatalogList_components_connection",
    __typename: "ComponentConnection",
    __connection_next_edge_index: 0,
    edges: { __refs: [] },
    pageInfo: {
      __ref: "client:root:__CatalogList_components_connection:pageInfo",
    },
  },
  "client:root:__CatalogList_components_connection:pageInfo": {
    __id: "client:root:__CatalogList_components_connection:pageInfo",
    __typename: "PageInfo",
    endCursor: null,
    hasNextPage: false,
    hasPreviousPage: false,
    startCursor: null,
  },
} as unknown as RecordMap;

/** The entry names on screen, in order (entry names are the h2s). */
const entryNames = (): (string | null)[] =>
  screen
    .queryAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);

const chip = (name: string): HTMLElement =>
  within(screen.getByRole("group", { name: "Filter by tier" })).getByRole(
    "button",
    { name },
  );

describe("CatalogList tiers", () => {
  it(
    "leaves a null-tier component out of the catalog, without fetching",
    () => {
      const fetchFn = createFetchSpy();
      render(catalogPage(untieredRecords, fetchFn));

      expect(entryNames()).toEqual(["Button"]);
      expect(
        screen.queryByRole("link", { name: "Orphan" }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText("Untiered")).not.toBeInTheDocument();
      expect(fetchFn).not.toHaveBeenCalled();
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "renders the honest empty state for a zero-edge connection, no fetch",
    () => {
      const fetchFn = createFetchSpy();
      render(catalogPage(emptyRecords, fetchFn));

      expect(entryNames()).toEqual([]);
      expect(
        screen.getByText("No components in the catalog."),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Load more" }),
      ).not.toBeInTheDocument();
      expect(fetchFn).not.toHaveBeenCalled();
    },
    HARNESS_TEST_TIMEOUT_MS,
  );
});

describe("CatalogList chips (?filters=chips, the default)", () => {
  it(
    "toggles a tier, selects all, clears the selection, shows the empty state",
    () => {
      const fetchFn = createFetchSpy();
      render(catalogPage(completeCatalogRecords, fetchFn));
      const all = ["Accordion", "Button", "Card", "BlogCard", "Quote", "Rule"];

      expect(entryNames()).toEqual(all);
      expect(chip("Sites")).toHaveAttribute("aria-pressed", "true");

      fireEvent.click(chip("Sites"));
      expect(chip("Sites")).toHaveAttribute("aria-pressed", "false");
      expect(entryNames()).toEqual(["Accordion", "Button", "Card"]);
      expect(screen.getByText("3 components")).toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
      expect(entryNames()).toEqual([]);
      expect(chip("Global")).toHaveAttribute("aria-pressed", "false");
      expect(
        screen.getByText(
          "No tiers selected. Choose a tier, or select all, to show components.",
        ),
      ).toBeInTheDocument();

      fireEvent.click(chip("Sites"));
      expect(entryNames()).toEqual(["BlogCard", "Quote", "Rule"]);

      fireEvent.click(screen.getByRole("button", { name: "Select all" }));
      expect(entryNames()).toEqual(all);
      expect(chip("Global")).toHaveAttribute("aria-pressed", "true");
      // The actions close the row, after the last chip.
      const filter = screen.getByRole("group", { name: "Filter by tier" });
      expect(
        within(filter)
          .getAllByRole("button")
          .map((button) => button.textContent)
          .slice(-2),
      ).toEqual(["Select all", "Clear selection"]);
      expect(fetchFn).not.toHaveBeenCalled();
    },
    HARNESS_TEST_TIMEOUT_MS,
  );
});

describe("CatalogList tabs (?filters=tabs)", () => {
  it(
    "reads the selected tier from the URL, All first",
    () => {
      const fetchFn = createFetchSpy();
      render(
        catalogPage(completeCatalogRecords, fetchFn, {
          url: "/components?filters=tabs&tier=sites",
        }),
      );

      const tabs = screen.getByRole("navigation", { name: "Filter by tier" });
      const links = within(tabs).getAllByRole("link");
      expect(links.map((link) => link.textContent)).toEqual([
        "All",
        "Global",
        "Apps",
        "Global/DataViews",
        "Sites",
        "Sites/WebComponentsPrototype",
      ]);
      expect(within(tabs).getByRole("link", { name: "Sites" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(
        within(tabs).getByRole("link", { name: "All" }),
      ).not.toHaveAttribute("aria-current");
      expect(entryNames()).toEqual(["BlogCard", "Quote", "Rule"]);
      expect(
        screen.queryByRole("group", { name: "Filter by tier" }),
      ).not.toBeInTheDocument();
      expect(fetchFn).not.toHaveBeenCalled();
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "selects one tier at a time on click, in place",
    async () => {
      const fetchFn = createFetchSpy();
      render(
        catalogPage(completeCatalogRecords, fetchFn, {
          url: "/components?filters=tabs",
          interactive: true,
        }),
      );
      const tabs = screen.getByRole("navigation", { name: "Filter by tier" });
      expect(within(tabs).getByRole("link", { name: "All" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(entryNames()).toHaveLength(6);

      fireEvent.click(within(tabs).getByRole("link", { name: "Global" }));
      await waitFor(() => {
        expect(entryNames()).toEqual(["Accordion", "Button", "Card"]);
      });
      expect(
        within(tabs).getByRole("link", { name: "Global" }),
      ).toHaveAttribute("aria-current", "page");

      fireEvent.click(within(tabs).getByRole("link", { name: "Apps" }));
      expect(
        await screen.findByText("No components in this tier."),
      ).toBeInTheDocument();
      expect(entryNames()).toEqual([]);

      fireEvent.click(within(tabs).getByRole("link", { name: "All" }));
      await waitFor(() => {
        expect(entryNames()).toHaveLength(6);
      });
      expect(fetchFn).not.toHaveBeenCalled();
    },
    HARNESS_TEST_TIMEOUT_MS,
  );
});
