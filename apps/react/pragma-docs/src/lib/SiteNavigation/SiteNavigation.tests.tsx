import { createMemoryAdapter, createRouter } from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { RelayEnvironmentProvider } from "react-relay";
import type { FetchFunction } from "relay-runtime";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import { describe, expect, it, vi } from "vitest";
import { createTestEnvironment } from "#testing";
import componentEntityRecordsButton from "../../domains/components/__fixtures__/componentEntityRecordsButton.js";
import { appRoutes, notFoundRoute } from "../../routes.js";
import {
  type ComponentLink,
  componentNavItems,
} from "./componentNavigation.js";
import SiteNavigation from "./SiteNavigation.js";

const BUTTON = "/components/ds%3Aglobal.component.button";

type Pair = readonly [name: string, curie: string];

const navNode = (
  name: string,
  curie: string,
  tier: string,
  {
    parts = [],
    specialized = [],
    inherits = false,
  }: {
    parts?: readonly Pair[];
    specialized?: readonly Pair[];
    inherits?: boolean;
  } = {},
) => ({
  node: {
    name,
    uri: `https://example.com/${curie}`,
    _meta: { curie },
    tier: { name: tier, uri: `https://example.com/${tier}` },
    subcomponents: {
      edges: parts.map(([partName, partCurie]) => ({
        node: {
          name: partName,
          uri: `https://example.com/${partCurie}`,
          _meta: { curie: partCurie },
        },
      })),
    },
    specializedBies: {
      edges: specialized.map(([memberName, memberCurie]) => ({
        node: {
          __typename: "Component",
          name: memberName,
          _meta: { curie: memberCurie },
        },
      })),
    },
    inheritsFroms: {
      edges: inherits
        ? [
            {
              node: {
                __typename: "Component",
                uri: "https://example.com/ds:global.component.button",
              },
            },
          ]
        : [],
    },
  },
});

const componentPage = {
  data: {
    components: {
      edges: [
        navNode("Button", "ds:global.component.button", "Global", {
          specialized: [["IconButton", "ds:global.component.icon_button"]],
        }),
        navNode("Accordion", "ds:global.component.accordion", "Global", {
          parts: [["Accordion.Item", "ds:global.subcomponent.accordion-item"]],
        }),
        navNode("IconButton", "ds:global.component.icon_button", "Global", {
          inherits: true,
        }),
        navNode("CodeSnippet", "ds:global.component.code_snippet", "Global"),
        navNode(
          "CodeSnippet.Header",
          "ds:global.component.code_snippet-header",
          "Global",
        ),
        navNode("SideNavigation", "ds:apps.component.side_navigation", "Apps"),
      ],
      pageInfo: { endCursor: null, hasNextPage: false },
    },
  },
};

const at = (url: string, fetchFn?: FetchFunction, records?: RecordMap) => {
  const router = createRouter(appRoutes, {
    adapter: createMemoryAdapter(url),
    notFound: notFoundRoute,
    context: { environment: createTestEnvironment() },
  });
  const tree = (): ReactElement => (
    <RelayEnvironmentProvider
      environment={createTestEnvironment({ fetchFn, records })}
    >
      <RouterProvider router={router}>
        <SiteNavigation />
      </RouterProvider>
    </RelayEnvironmentProvider>
  );
  return { router, tree };
};

const LENSES = [
  "Home",
  "Components",
  "Definitions",
  "Standards",
  "Journeys",
  "Guides",
];

describe("SiteNavigation", () => {
  const sections = (root: ParentNode) =>
    [...root.querySelectorAll(".site-navigation-section a")].map((link) => [
      link.textContent,
      link.getAttribute("aria-expanded"),
      link.getAttribute("aria-keyshortcuts"),
    ]);
  const groups = (root: ParentNode) =>
    [...root.querySelectorAll(".side-navigation-group")].map((group) =>
      [...group.querySelectorAll(":scope > .list > li > .row")].map(
        (row) => row.textContent,
      ),
    );

  it("server-renders the sections in their order, with the open one from the route", () => {
    const html = renderToString(at("/").tree());
    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.append(host);
    const rail = host.querySelector(".ds.side-navigation");
    expect(rail).toHaveClass("site-navigation-rail", "spacing-control-group");
    const lenses = screen.getByRole("navigation", { name: "Lenses" });
    const home = within(lenses).getByRole("link", { name: "Home" });
    expect(home).toHaveAttribute("href", "/");
    expect(home).toHaveAttribute("aria-current", "page");
    expect(home.closest(".side-navigation-item")).toHaveAttribute(
      "data-active",
    );
    expect(sections(lenses)).toEqual(
      LENSES.map((name, index) => [
        name,
        String(index === 0),
        String(index + 1),
      ]),
    );
    // Home is first, so every other section sits below it.
    expect(groups(lenses)).toEqual([["Home"], LENSES.slice(1)]);
    // No key hints are drawn; the keys stay in aria-keyshortcuts.
    expect(
      host.querySelector("kbd:not(.prism-command-palette-shortcut)"),
    ).toBeNull();
    expect(screen.getByRole("link", { name: "Playground" })).toHaveAttribute(
      "href",
      "/playground",
    );
    expect(screen.getByRole("link", { name: "Demo sign-in" })).toHaveAttribute(
      "href",
      "/account?auth=1",
    );
    // The navigation draws no icons.
    expect(
      host.querySelectorAll(".ds.side-navigation .start > *"),
    ).toHaveLength(0);
    // The theme lives in the frame's toolbar, not the navigation.
    expect(screen.queryByRole("combobox")).toBeNull();
    host.remove();
  });

  it("opens Components in its place, with tiers that disclose their components and the page's sections", async () => {
    const fetchFn = vi.fn(() => Promise.resolve(componentPage));
    const { container } = render(
      at(
        BUTTON,
        fetchFn as unknown as FetchFunction,
        componentEntityRecordsButton,
      ).tree(),
    );
    const header = container.querySelector(".site-navigation-open a");
    expect(header?.textContent).toBe("Components");
    expect(header).toHaveAttribute("aria-expanded", "true");
    // Before the index arrives the open header stands for the page.
    expect(header).toHaveAttribute("aria-current", "true");

    const lenses = screen.getByRole("navigation", { name: "Lenses" });
    const button = await within(lenses).findByRole("link", { name: "Button" });
    expect(button).toHaveAttribute("href", BUTTON);
    expect(button).toHaveAttribute("aria-current", "page");
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [above, open, below] = groups(lenses);
    expect(above).toEqual(["Home", "Components"]);
    expect(below).toEqual(LENSES.slice(2));
    expect(open).toEqual(["All components"]);
    expect(
      within(lenses)
        .getByRole("link", { name: "All components" })
        .closest(".site-navigation-overview"),
    ).not.toBeNull();

    // The tiers are disclosures; the current component's is open.
    const tiers = [
      ...container.querySelectorAll<HTMLDetailsElement>(
        ".site-navigation-tier > details",
      ),
    ];
    expect(
      tiers.map((tier) => tier.querySelector("summary")?.textContent),
    ).toEqual(["Global", "Apps"]);
    await waitFor(() =>
      expect(tiers.map((tier) => tier.open)).toEqual([true, false]),
    );
    // A tier's toggle discloses without navigating.
    expect(tiers[1].querySelector("summary a")).toBeNull();

    // The page's sections follow its row, in the page's order; its family
    // members come after them, and no tier lists them at the top level.
    const rows = [...tiers[0].querySelectorAll(".row")].map(
      (row) => row.textContent,
    );
    const contents = [
      ...container.querySelectorAll(".site-navigation-contents a"),
    ];
    expect(rows.slice(0, 3)).toEqual(["Global", "Accordion", "Button"]);
    expect(rows.slice(3, 3 + contents.length)).toEqual(
      contents.map((link) => link.textContent),
    );
    expect(rows.slice(3 + contents.length)).toEqual([
      "IconButton",
      "CodeSnippet",
    ]);
    expect(
      [...container.querySelectorAll(".site-navigation-child a")].map(
        (link) => [link.textContent, link.getAttribute("href")],
      ),
    ).toEqual([
      ["IconButton", "/components/ds%3Aglobal.component.icon_button"],
    ]);
    expect(contents.map((link) => link.getAttribute("href"))).toEqual(
      expect.arrayContaining([
        "#example",
        "#component-entity-properties",
        "#component-entity-relations",
      ]),
    );
    expect(contents[0]).toHaveAttribute("href", "#example");
  });

  it.each([
    "/components/ds:global.component.button",
    "/components/ds%3Aglobal.component.button/",
  ])(
    "marks the current page, opens its tier and nests its family on the equivalent address %s",
    async (url) => {
      const fetchFn = vi.fn(() => Promise.resolve(componentPage));
      const { container } = render(
        at(
          url,
          fetchFn as unknown as FetchFunction,
          componentEntityRecordsButton,
        ).tree(),
      );
      const lenses = screen.getByRole("navigation", { name: "Lenses" });
      const button = await within(lenses).findByRole("link", {
        name: "Button",
      });
      expect(button).toHaveAttribute("href", BUTTON);
      expect(button).toHaveAttribute("aria-current", "page");
      const tier = container.querySelector<HTMLDetailsElement>(
        ".site-navigation-tier > details",
      );
      await waitFor(() => expect(tier?.open).toBe(true));
      expect(
        [...container.querySelectorAll(".site-navigation-child a")].map(
          (link) => link.textContent,
        ),
      ).toEqual(["IconButton"]);
      expect(
        container.querySelectorAll(".site-navigation-contents a").length,
      ).toBeGreaterThan(0);
    },
  );

  it("keeps the sections above the open one at the top and the rest below", () => {
    const fetchFn = vi.fn(() => Promise.resolve(componentPage));
    const { container } = render(
      at(
        "/standards/cs%3Areact.component.link_component",
        fetchFn as unknown as FetchFunction,
      ).tree(),
    );
    expect(sections(container).map(([name]) => name)).toEqual(LENSES);
    expect(groups(container)).toEqual([
      ["Home", "Components", "Definitions", "Standards"],
      ["Journeys", "Guides"],
    ]);
    expect(container.querySelector(".site-navigation-open a")).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(fetchFn).not.toHaveBeenCalled();
  });
  it("opens a lens from its key, unless the reader is typing", async () => {
    const { router, tree } = at("/");
    render(tree());
    const navigate = vi.spyOn(router, "navigate");
    const input = document.createElement("input");
    document.body.append(input);
    await act(async () => {
      fireEvent.keyDown(input, { key: "3" });
      fireEvent.keyDown(document.body, { key: "3", ctrlKey: true });
    });
    expect(navigate).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.keyDown(document.body, { key: "3" });
    });
    expect(navigate).toHaveBeenCalledWith("definitions");
    input.remove();
  });
});

const link = (
  uri: string,
  name: string | null,
  tier: string,
  extra: Partial<ComponentLink> = {},
): ComponentLink => ({
  uri,
  graphUri: `https://example.com/${uri}`,
  name,
  tier,
  parts: [],
  specializedBy: [],
  inherits: false,
  ...extra,
});

const href = (uri: string) => `/components/${uri}`;

describe("componentNavItems", () => {
  it("makes each documented tier, in order, a disclosure of its components by name", () => {
    expect(
      componentNavItems(
        [
          link("ds:b", "Tabs", "Global"),
          link("ds:c", null, "Apps"),
          link("ds:a", "Accordion", "Global"),
          link("ds:d", "Instance", "Apps/LXD"),
          link("ds:e", "Loose", "Untiered"),
        ],
        href,
      ),
    ).toEqual([
      {
        key: "tier-global",
        label: "Global",
        className: "site-navigation-tier",
        items: [
          { label: "Accordion", url: "/components/ds:a" },
          { label: "Tabs", url: "/components/ds:b" },
        ],
      },
      {
        key: "tier-apps",
        label: "Apps",
        className: "site-navigation-tier",
        items: [{ label: "ds:c", url: "/components/ds:c" }],
      },
    ]);
  });

  it("shows a tier's display label, matched on its graph name", () => {
    expect(
      componentNavItems(
        [link("ds:f", "QueryBar", "Global/DataViews")],
        href,
      ).map(({ key, label }) => [key, label]),
    ).toEqual([["tier-global-dataviews", "Data Views"]]);
  });

  it("lists Sites/WebComponentsPrototype components under Sites", () => {
    expect(
      componentNavItems(
        [
          link("ds:s", "Tabs", "Sites"),
          link("ds:g", "Tabs", "Sites/WebComponentsPrototype"),
          link("ds:h", "List", "Sites/WebComponentsPrototype"),
        ],
        href,
      ).map(({ key, label, items }) => [
        key,
        label,
        items.map((item) => item.url),
      ]),
    ).toEqual([
      [
        "tier-sites",
        "Sites",
        ["/components/ds:h", "/components/ds:s", "/components/ds:g"],
      ],
    ]);
  });

  describe("parts and family members", () => {
    const structure = [
      link("ds:button", "Button", "Global", {
        specializedBy: [
          { uri: "ds:icon", name: "IconButton" },
          { uri: "ds:filter", name: "FilterButton" },
        ],
      }),
      link("ds:icon", "IconButton", "Global", { inherits: true }),
      link("ds:filter", "FilterButton", "Global/DataViews", {
        inherits: true,
      }),
      link("ds:card", "Card", "Global", {
        parts: [
          {
            uri: "ds:card-header",
            graphUri: "https://example.com/ds:card-header",
            name: "Card.Header",
          },
        ],
      }),
      link("ds:global.component.snippet", "CodeSnippet", "Global"),
      link(
        "ds:global.component.snippet-header",
        "CodeSnippet.Header",
        "Global",
      ),
      link(
        "ds:global.component.snippet-content",
        "CodeSnippet.Content",
        "Global",
      ),
    ];
    const rows = (current?: string) =>
      componentNavItems(structure, href, current).map(({ label, items }) => [
        label,
        items.map((item) => item.label),
      ]);

    it("are not listed at the top level of a tier", () => {
      expect(rows()).toEqual([["Global", ["Button", "Card", "CodeSnippet"]]]);
    });

    it("nest under the parent on its page: family members, graph parts and named parts", () => {
      expect(rows("ds:button")).toEqual([
        [
          "Global",
          ["Button", "FilterButton", "IconButton", "Card", "CodeSnippet"],
        ],
      ]);
      expect(rows("ds:card")).toEqual([
        ["Global", ["Button", "Card", "Card.Header", "CodeSnippet"]],
      ]);
      expect(rows("ds:global.component.snippet")).toEqual([
        [
          "Global",
          [
            "Button",
            "Card",
            "CodeSnippet",
            "CodeSnippet.Content",
            "CodeSnippet.Header",
          ],
        ],
      ]);
    });

    it("keep the parent open, with the child as the current page, on a child's page", () => {
      const items = componentNavItems(
        structure,
        href,
        "ds:global.component.snippet-header",
      )[0].items;
      expect(items.map((item) => item.label)).toEqual([
        "Button",
        "Card",
        "CodeSnippet",
        "CodeSnippet.Content",
        "CodeSnippet.Header",
      ]);
      expect(items.at(-1)?.url).toBe(
        href("ds:global.component.snippet-header"),
      );
      expect(items.at(-1)?.className).toBe("site-navigation-child");
    });

    describe("through a hidden parent", () => {
      const part = (uri: string, name: string) => ({
        uri,
        graphUri: `https://example.com/${uri}`,
        name,
      });
      const chain = [
        link("ds:tooltip", "Tooltip", "Global", {
          specializedBy: [{ uri: "ds:data", name: "DataTooltip" }],
        }),
        link("ds:data", "DataTooltip", "Global", {
          inherits: true,
          parts: [
            part("ds:legend", "ChartLegend"),
            part("ds:legend-item", "ChartLegendItem"),
          ],
        }),
        link("ds:loop-a", "LoopA", "Global", {
          specializedBy: [{ uri: "ds:loop-b", name: "LoopB" }],
        }),
        link("ds:loop-b", "LoopB", "Global", {
          inherits: true,
          parts: [
            {
              uri: "ds:loop-a",
              graphUri: "https://example.com/loop-a-part",
              name: "LoopA",
            },
          ],
        }),
      ];
      const branch = (current?: string) =>
        componentNavItems(chain, href, current)[0].items.map((item) => [
          item.label,
          item.className ?? "",
        ]);

      it("keeps the hidden family member out of the tier list", () => {
        expect(branch()).toEqual([
          ["LoopA", ""],
          ["Tooltip", ""],
        ]);
      });

      it("lists Tooltip > DataTooltip > its parts on the member's page", () => {
        expect(branch("ds:data")).toEqual([
          ["LoopA", ""],
          ["Tooltip", ""],
          ["DataTooltip", "site-navigation-child"],
          ["ChartLegend", "site-navigation-child site-navigation-child-nested"],
          [
            "ChartLegendItem",
            "site-navigation-child site-navigation-child-nested",
          ],
        ]);
      });

      it("keeps the whole branch open on one of the member's parts", () => {
        const items = componentNavItems(chain, href, "ds:legend")[0].items;
        expect(items.map((item) => item.label)).toEqual([
          "LoopA",
          "Tooltip",
          "DataTooltip",
          "ChartLegend",
          "ChartLegendItem",
        ]);
        expect(items.find((item) => item.label === "ChartLegend")?.url).toBe(
          href("ds:legend"),
        );
      });

      it("terminates on a cycle of family members", () => {
        expect(
          componentNavItems(chain, href, "ds:loop-b")[0].items.map(
            (item) => item.label,
          ),
        ).toEqual(["LoopA", "LoopB", "LoopA", "Tooltip"]);
      });
    });
  });
});
