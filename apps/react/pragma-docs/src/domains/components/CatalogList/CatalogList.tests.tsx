/**
 * CatalogList's filter contract: only the tiers in `CATALOG_TIERS` are
 * shown (a schema-legal null tier is left out — proven with a synthetic
 * record map, because the live graph currently has zero null tiers); the
 * chips are a multi-select that starts all on, with Invert and "Show all
 * tiers" once narrowed, and an honest empty state; the tabs are a single
 * select read from the URL.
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
import withCatalogStructure from "../__fixtures__/withCatalogStructure.js";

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

/** The entry names on screen, in order (h2 in the plain list, h3 in groups). */
const entryNames = (): (string | null)[] =>
  [...document.querySelectorAll(".catalog-item-name")].map(
    (name) => name.textContent,
  );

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
      render(catalogPage(withCatalogStructure(untieredRecords), fetchFn));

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
      render(catalogPage(withCatalogStructure(emptyRecords), fetchFn));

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

const ALL = ["Accordion", "Button", "Card", "BlogCard", "Quote", "Rule"];
const TIER_CHIPS = ["Global", "Apps", "Data Views", "Sites"];
/** The chips that read as pressed, in display order. */
const pressedChips = (): string[] =>
  TIER_CHIPS.filter(
    (name) => chip(name).getAttribute("aria-pressed") === "true",
  );

describe("CatalogList chips (?filters=chips, the default)", () => {
  it(
    "isolates a tier from everything, adds and removes, inverts, and clears",
    async () => {
      const fetchFn = createFetchSpy();
      render(
        catalogPage(completeCatalogRecords, fetchFn, { interactive: true }),
      );

      // All on: every chip pressed, every tier shown.
      expect(entryNames()).toEqual(ALL);
      expect(pressedChips()).toEqual(TIER_CHIPS);
      // Invert and the X act on a narrowed selection, so all on hides them.
      expect(
        screen.queryByRole("button", { name: "Clear selection" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Invert" }),
      ).not.toBeInTheDocument();

      // From all on, one click isolates that tier.
      fireEvent.click(chip("Sites"));
      await waitFor(() => {
        expect(entryNames()).toEqual(["BlogCard", "Quote", "Rule"]);
      });
      expect(pressedChips()).toEqual(["Sites"]);
      expect(
        screen.getByRole("button", { name: "Clear selection" }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Invert" }),
      ).toBeInTheDocument();

      // Later clicks add a tier…
      fireEvent.click(chip("Global"));
      await waitFor(() => {
        expect(entryNames()).toEqual(ALL);
      });
      expect(pressedChips()).toEqual(["Global", "Sites"]);

      // …and remove one.
      fireEvent.click(chip("Sites"));
      await waitFor(() => {
        expect(entryNames()).toEqual(["Accordion", "Button", "Card"]);
      });
      expect(pressedChips()).toEqual(["Global"]);

      // Invert swaps the pressed and unpressed chips.
      fireEvent.click(screen.getByRole("button", { name: "Invert" }));
      await waitFor(() => {
        expect(entryNames()).toEqual(["BlogCard", "Quote", "Rule"]);
      });
      expect(pressedChips()).toEqual(
        TIER_CHIPS.filter((name) => name !== "Global"),
      );

      // The X turns every chip back on.
      fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
      await waitFor(() => {
        expect(entryNames()).toEqual(ALL);
      });
      expect(pressedChips()).toEqual(TIER_CHIPS);
      expect(
        screen.queryByRole("button", { name: "Clear selection" }),
      ).not.toBeInTheDocument();

      // Turning off the last pressed chip returns to all on.
      fireEvent.click(chip("Global"));
      await waitFor(() => {
        expect(entryNames()).toEqual(["Accordion", "Button", "Card"]);
      });
      fireEvent.click(chip("Global"));
      await waitFor(() => {
        expect(entryNames()).toEqual(ALL);
      });
      expect(pressedChips()).toEqual(TIER_CHIPS);

      // Turning on the last unpressed chip does too.
      fireEvent.click(chip("Global"));
      await waitFor(() => {
        expect(pressedChips()).toEqual(["Global"]);
      });
      const others = TIER_CHIPS.filter((entry) => entry !== "Global");
      for (const [index, name] of others.entries()) {
        fireEvent.click(chip(name));
        if (index < others.length - 1) {
          await waitFor(() => {
            expect(pressedChips()).toContain(name);
          });
        }
      }
      await waitFor(() => {
        expect(pressedChips()).toEqual(TIER_CHIPS);
      });
      expect(entryNames()).toEqual(ALL);
      expect(
        screen.queryByRole("button", { name: "Invert" }),
      ).not.toBeInTheDocument();
      expect(fetchFn).not.toHaveBeenCalled();
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "reads the selection from ?tiers= on first render, ignoring the retired Site Web Components slug",
    () => {
      const fetchFn = createFetchSpy();
      render(
        catalogPage(completeCatalogRecords, fetchFn, {
          url: "/components?tiers=sites,sites-webcomponentsprototype,nonsense",
        }),
      );
      expect(entryNames()).toEqual(["BlogCard", "Quote", "Rule"]);
      expect(pressedChips()).toEqual(["Sites"]);
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "lists a Sites/WebComponentsPrototype component under Sites",
    () => {
      const fetchFn = createFetchSpy();
      const prototypeTier =
        "https://ds.canonical.com/sites_webcomponentsprototype";
      const records = {
        ...completeCatalogRecords,
        [prototypeTier]: {
          __id: prototypeTier,
          __typename: "Tier",
          name: "Sites/WebComponentsPrototype",
          uri: prototypeTier,
        },
        "https://ds.canonical.com/sites.component.quote": {
          ...completeCatalogRecords[
            "https://ds.canonical.com/sites.component.quote"
          ],
          tier: { __ref: prototypeTier },
        },
      } as typeof completeCatalogRecords;
      render(catalogPage(records, fetchFn, { url: "/components?tiers=sites" }));
      expect(entryNames()).toEqual(["BlogCard", "Quote", "Rule"]);
      expect(pressedChips()).toEqual(["Sites"]);
    },
    HARNESS_TEST_TIMEOUT_MS,
  );
});

describe("CatalogList tabs (?filters=tabs)", () => {
  it(
    "shows one tier at a time, Global first and by default, no All tab",
    () => {
      const fetchFn = createFetchSpy();
      render(
        catalogPage(completeCatalogRecords, fetchFn, {
          url: "/components?filters=tabs",
        }),
      );

      const tabs = screen.getByRole("navigation", { name: "Filter by tier" });
      expect(
        within(tabs)
          .getAllByRole("link")
          .map((link) => link.textContent),
      ).toEqual(["Global", "Apps", "Data Views", "Sites"]);
      expect(
        within(tabs).getByRole("link", { name: "Global" }),
      ).toHaveAttribute("aria-current", "page");
      expect(entryNames()).toEqual(["Accordion", "Button", "Card"]);
      expect(
        screen.queryByRole("group", { name: "Filter by tier" }),
      ).not.toBeInTheDocument();
      expect(fetchFn).not.toHaveBeenCalled();
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "switches tier on click, in place",
    async () => {
      const fetchFn = createFetchSpy();
      render(
        catalogPage(completeCatalogRecords, fetchFn, {
          url: "/components?filters=tabs&tier=sites",
          interactive: true,
        }),
      );
      const tabs = screen.getByRole("navigation", { name: "Filter by tier" });
      expect(within(tabs).getByRole("link", { name: "Sites" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(entryNames()).toEqual(["BlogCard", "Quote", "Rule"]);

      fireEvent.click(within(tabs).getByRole("link", { name: "Apps" }));
      expect(
        await screen.findByText("No components in this tier."),
      ).toBeInTheDocument();

      fireEvent.click(within(tabs).getByRole("link", { name: "Global" }));
      await waitFor(() => {
        expect(entryNames()).toEqual(["Accordion", "Button", "Card"]);
      });
      expect(fetchFn).not.toHaveBeenCalled();
    },
    HARNESS_TEST_TIMEOUT_MS,
  );
});

describe("CatalogList layouts (?layout=)", () => {
  it(
    "is thumbnails by default (flat is an alias), list and cards on request",
    () => {
      const fetchFn = createFetchSpy();
      for (const [url, layout] of [
        ["/components", "thumbnails"],
        ["/components?layout=flat", "thumbnails"],
        ["/components?layout=list", "list"],
      ] as const) {
        const { container, unmount } = render(
          catalogPage(completeCatalogRecords, fetchFn, { url }),
        );
        expect(
          container.querySelector(`.catalog-layout-${layout}`),
        ).not.toBeNull();
        unmount();
      }
      render(
        catalogPage(completeCatalogRecords, fetchFn, {
          url: "/components?filters=tabs&layout=cards",
        }),
      );
      expect(document.querySelector(".catalog-layout-cards")).not.toBeNull();
      // A tab keeps the non-default layout in its address.
      expect(
        within(screen.getByRole("navigation", { name: "Filter by tier" }))
          .getByRole("link", { name: "Sites" })
          .getAttribute("href"),
      ).toBe("/components?filters=tabs&layout=cards&tier=sites");
    },
    HARNESS_TEST_TIMEOUT_MS,
  );
});

/** The group headings on screen, in order. */
const groupNames = (): (string | null)[] =>
  screen
    .queryAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);

describe("CatalogList groups (?groups=category, the By category switch)", () => {
  it(
    "is a plain list by default and groups through the switch, keeping the filter",
    async () => {
      const fetchFn = createFetchSpy();
      const { container } = render(
        catalogPage(completeCatalogRecords, fetchFn, {
          url: "/components?tiers=sites&layout=list",
          interactive: true,
        }),
      );
      const toggle = screen.getByRole("switch", { name: "By category" });
      expect(toggle).not.toBeChecked();
      expect(container.querySelector(".catalog-groups")).toBeNull();
      expect(container.querySelectorAll(".catalog-entries")).toHaveLength(1);

      fireEvent.click(toggle);
      await waitFor(() => {
        expect(groupNames()).toEqual([
          "Content and text",
          "Layout and containers",
        ]);
      });
      expect(screen.getByRole("switch", { name: "By category" })).toBeChecked();
      // The chip selection and the layout survive the switch.
      expect(screen.getByRole("button", { name: "Sites" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(container.querySelector(".catalog-layout-list")).not.toBeNull();

      // …and the grouping survives a chip change.
      fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
      await waitFor(() => {
        expect(groupNames()).toEqual([
          "Actions",
          "Content and text",
          "Layout and containers",
        ]);
      });

      fireEvent.click(screen.getByRole("switch", { name: "By category" }));
      await waitFor(() => {
        expect(container.querySelector(".catalog-groups")).toBeNull();
      });
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "keeps the grouping in the tabs' addresses",
    () => {
      const fetchFn = createFetchSpy();
      render(
        catalogPage(completeCatalogRecords, fetchFn, {
          url: "/components?filters=tabs&groups=category",
        }),
      );
      expect(
        within(screen.getByRole("navigation", { name: "Filter by tier" }))
          .getByRole("link", { name: "Sites" })
          .getAttribute("href"),
      ).toBe("/components?filters=tabs&groups=category&tier=sites");
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "puts entries under their groups, in the fixed order, all open",
    () => {
      const fetchFn = createFetchSpy();
      const { container } = render(
        catalogPage(completeCatalogRecords, fetchFn, {
          url: "/components?groups=category",
        }),
      );
      expect(groupNames()).toEqual([
        "Actions",
        "Content and text",
        "Layout and containers",
      ]);
      const groups = [...container.querySelectorAll("details.catalog-group")];
      expect(groups.every((group) => group.hasAttribute("open"))).toBe(true);
      const names = (group: Element | undefined) =>
        [...(group?.querySelectorAll("h3") ?? [])].map((h) => h.textContent);
      expect(names(groups[0])).toEqual(["Button"]);
      expect(names(groups[2])).toEqual([
        "Accordion",
        "Card",
        "BlogCard",
        "Rule",
      ]);
      expect(fetchFn).not.toHaveBeenCalled();
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "keeps a collapsed group closed when a filter removes and restores it",
    async () => {
      const fetchFn = createFetchSpy();
      const { container } = render(
        catalogPage(completeCatalogRecords, fetchFn, {
          url: "/components?groups=category",
          interactive: true,
        }),
      );
      const group = (id: string) =>
        container.querySelector<HTMLDetailsElement>(
          `details[data-group="${id}"]`,
        );
      const actions = group("actions");
      if (!actions) throw new Error("no Actions group");
      actions.open = false;
      fireEvent(actions, new Event("toggle"));

      // Isolating Sites unmounts Actions (Button is Global); showing every
      // tier mounts it again from the list's own collapsed state.
      fireEvent.click(screen.getByRole("button", { name: "Sites" }));
      await waitFor(() => {
        expect(group("actions")).toBeNull();
      });
      fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
      await waitFor(() => {
        expect(group("actions")).not.toBeNull();
      });
      expect(group("actions")?.open).toBe(false);
      expect(group("layout")?.open).toBe(true);
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "leaves out a family member (inheritsFroms)",
    () => {
      const fetchFn = createFetchSpy();
      // Card specializes Button in this synthetic record map: the structure
      // is added again over the capture, with one inheritsFroms edge.
      const records = withCatalogStructure(
        Object.fromEntries(
          Object.entries(completeCatalogRecords).filter(
            ([id]) => !/:(subcomponents|inheritsFroms)\(/.test(id),
          ),
        ) as typeof completeCatalogRecords,
        {
          inherits: {
            "https://ds.canonical.com/global.component.card":
              "https://ds.canonical.com/global.component.button",
          },
        },
      );
      render(catalogPage(records, fetchFn));
      expect(screen.queryByRole("link", { name: "Card" })).toBeNull();
      expect(screen.getByRole("link", { name: "Button" })).toBeInTheDocument();
      expect(fetchFn).not.toHaveBeenCalled();
    },
    HARNESS_TEST_TIMEOUT_MS,
  );

  it(
    "lists names only under a group heading in the list layout",
    () => {
      const fetchFn = createFetchSpy();
      const { container } = render(
        catalogPage(completeCatalogRecords, fetchFn, {
          url: "/components?layout=list&groups=category",
        }),
      );
      expect(groupNames()).toEqual([
        "Actions",
        "Content and text",
        "Layout and containers",
      ]);
      expect(container.querySelectorAll(".catalog-item-preview")).toHaveLength(
        0,
      );
      expect(
        [
          ...container.querySelectorAll(
            'details[data-group="layout"] .catalog-entries a',
          ),
        ].map((link) => link.textContent),
      ).toEqual(["Accordion", "Card", "BlogCard", "Rule"]);
    },
    HARNESS_TEST_TIMEOUT_MS,
  );
});
