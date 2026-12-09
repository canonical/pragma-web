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
import { hiddenFromCatalog } from "../../domains/components/catalogVisibility.js";
import { appRoutes, notFoundRoute } from "../../routes.js";
import { componentNavItems } from "./componentNavigation.js";
import SiteNavigation from "./SiteNavigation.js";

const BUTTON = "/components/ds%3Aglobal.component.button";

const componentPage = {
  data: {
    components: {
      edges: [
        ["Button", "ds:global.component.button", "Global"],
        ["Accordion", "ds:global.component.accordion", "Global"],
        ["SideNavigation", "ds:apps.component.side_navigation", "Apps"],
      ].map(([name, curie, tier]) => ({
        node: {
          name,
          uri: `https://example.com/${curie}`,
          _meta: { curie },
          tier: { name: tier, uri: `https://example.com/${tier}` },
        },
      })),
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
    // The Components link only navigates: its disclosure state is its
    // button's, so it carries no aria-expanded.
    expect(sections(lenses)).toEqual(
      LENSES.map((name, index) => [
        name,
        name === "Components" ? null : String(index === 0),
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
    expect(header).not.toHaveAttribute("aria-expanded");
    // Before the index arrives the open header stands for the page.
    expect(header).toHaveAttribute("aria-current", "true");

    const lenses = screen.getByRole("navigation", { name: "Lenses" });
    const button = await within(lenses).findByRole("link", { name: "Button" });
    expect(button).toHaveAttribute("href", BUTTON);
    expect(button).toHaveAttribute("aria-current", "page");
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [above, , below] = groups(lenses);
    expect(above).toEqual(["Home", "Components"]);
    expect(below).toEqual(LENSES.slice(2));
    // Components goes straight to its tiers: no overview row.
    expect(
      within(lenses).queryByRole("link", { name: "All components" }),
    ).toBeNull();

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

    // The page's sections follow its row, in the page's order.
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
    "marks the current page, opens its tier and lists its sections on the equivalent address %s",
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
        container.querySelectorAll(".site-navigation-contents a").length,
      ).toBeGreaterThan(0);
    },
  );

  it("puts a rule above every section but the first, on either side of the open one", () => {
    for (const [url, fetchFn] of [
      ["/", undefined],
      ["/standards/cs%3Areact.component.link_component", undefined],
    ] as const) {
      const { container, unmount } = render(at(url, fetchFn).tree());
      expect(
        [...container.querySelectorAll(".site-navigation-section")].map((row) =>
          row.classList.contains("site-navigation-ruled"),
        ),
      ).toEqual([false, true, true, true, true, true]);
      unmount();
    }
  });

  it("folds the open Components section away from its chevron and opens it again", async () => {
    const fetchFn = vi.fn(() => Promise.resolve(componentPage));
    const { container } = render(
      at(
        BUTTON,
        fetchFn as unknown as FetchFunction,
        componentEntityRecordsButton,
      ).tree(),
    );
    const lenses = screen.getByRole("navigation", { name: "Lenses" });
    await within(lenses).findByRole("link", { name: "Button" });
    const toggle = within(lenses).getByRole("button", {
      name: "Component tiers",
    });
    const header = container.querySelector(".site-navigation-open a");
    // The disclosure state is the button's alone; the link only navigates.
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(header).not.toHaveAttribute("aria-expanded");
    const controls = (toggle.getAttribute("aria-controls") ?? "")
      .split(" ")
      .filter(Boolean);
    expect(controls.length).toBeGreaterThan(0);
    expect(
      controls.every((id) => container.querySelector(`#${CSS.escape(id)}`)),
    ).toBe(true);

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(header).not.toHaveAttribute("aria-expanded");
    // Every section stays, the open one still marked. The tiers stay in the
    // page, hidden, so aria-controls still resolves.
    const tiers = [
      ...container.querySelectorAll<HTMLElement>(".site-navigation-tier"),
    ];
    expect(tiers.length).toBe(controls.length);
    expect(tiers.every((tier) => tier.hidden)).toBe(true);
    expect(tiers.map((tier) => tier.id)).toEqual(controls);
    expect(header).toHaveAttribute("aria-current", "true");
    expect(sections(container).map(([name]) => name)).toEqual(LENSES);

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(tiers.some((tier) => tier.hidden)).toBe(false);
    expect(
      await within(lenses).findByRole("link", { name: "Button" }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("remembers the fold per address, so Back lands on each page as the reader left it", async () => {
    const fetchFn = vi.fn(() => Promise.resolve(componentPage));
    const { router, tree } = at(
      "/components",
      fetchFn as unknown as FetchFunction,
      componentEntityRecordsButton,
    );
    const { container } = render(tree());
    const lenses = screen.getByRole("navigation", { name: "Lenses" });
    await waitFor(() =>
      expect(container.querySelector(".site-navigation-tier")).not.toBeNull(),
    );
    const toggle = () =>
      within(lenses).getByRole("button", { name: "Component tiers" });
    const go = async (path: "components" | "componentEntity") => {
      await act(async () => {
        if (path === "components") router.navigate("components");
        else
          router.navigate("componentEntity", {
            params: { uri: "ds:global.component.button" },
          });
      });
    };

    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "false");

    // A page of its own starts expanded, and folds on its own.
    await go("componentEntity");
    await waitFor(() =>
      expect(toggle()).toHaveAttribute("aria-expanded", "true"),
    );
    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "false");

    // Back on the catalog, its own fold is still there…
    await go("components");
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "true");

    // …and so is the Button page's.
    await go("componentEntity");
    await waitFor(() =>
      expect(toggle()).toHaveAttribute("aria-expanded", "false"),
    );
  });

  it("lists a part and a family member as flat tier links, though the catalog hides them", async () => {
    // Records as the graph carries them: a part named `<parent>-<part>`, and
    // a family member that inherits from the component it specializes.
    const records = [
      { name: "Button", curie: "ds:global.component.button", inherits: false },
      {
        name: "IconButton",
        curie: "ds:global.component.icon_button",
        inherits: true,
      },
      {
        name: "CodeSnippet",
        curie: "ds:global.component.code_snippet",
        inherits: false,
      },
      {
        name: "CodeSnippet.Header",
        curie: "ds:global.component.code_snippet-header",
        inherits: false,
      },
    ].map((record) => ({
      ...record,
      uri: `https://ds.canonical.com/${record.curie.slice(3)}`,
    }));
    const catalogHides = hiddenFromCatalog(
      records.map(({ uri, curie, inherits }) => ({
        uri,
        curie,
        subcomponentUris: [],
        inherits,
      })),
    );
    expect(
      records
        .filter(({ uri }) => catalogHides.has(uri))
        .map(({ name }) => name),
    ).toEqual(["IconButton", "CodeSnippet.Header"]);

    const fetchFn = vi.fn(() =>
      Promise.resolve({
        data: {
          components: {
            edges: records.map(({ name, curie, uri }) => ({
              node: {
                name,
                uri,
                _meta: { curie },
                tier: {
                  name: "Global",
                  uri: "https://ds.canonical.com/global",
                },
              },
            })),
            pageInfo: { endCursor: null, hasNextPage: false },
          },
        },
      }),
    );
    const { container } = render(
      at("/components", fetchFn as unknown as FetchFunction).tree(),
    );
    await waitFor(() =>
      expect(container.querySelector(".site-navigation-tier")).not.toBeNull(),
    );
    const tier = container.querySelector(".site-navigation-tier");
    expect(
      [...(tier?.querySelectorAll("a") ?? [])].map((link) => [
        link.textContent,
        link.getAttribute("href"),
      ]),
    ).toEqual([
      ["Button", "/components/ds%3Aglobal.component.button"],
      ["CodeSnippet", "/components/ds%3Aglobal.component.code_snippet"],
      [
        "CodeSnippet.Header",
        "/components/ds%3Aglobal.component.code_snippet-header",
      ],
      ["IconButton", "/components/ds%3Aglobal.component.icon_button"],
    ]);
    expect(container.querySelector(".site-navigation-child")).toBeNull();
  });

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

describe("componentNavItems", () => {
  it("makes each documented tier, in order, a disclosure of its components by name", () => {
    expect(
      componentNavItems(
        [
          { uri: "ds:b", name: "Tabs", tier: "Global" },
          { uri: "ds:c", name: null, tier: "Apps" },
          { uri: "ds:a", name: "Accordion", tier: "Global" },
          { uri: "ds:d", name: "Instance", tier: "Apps/LXD" },
          { uri: "ds:e", name: "Loose", tier: "Untiered" },
        ],
        (uri) => `/components/${uri}`,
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
        [{ uri: "ds:f", name: "QueryBar", tier: "Global/DataViews" }],
        (uri) => `/components/${uri}`,
      ).map(({ key, label }) => [key, label]),
    ).toEqual([["tier-global-dataviews", "Data Views"]]);
  });

  it("lists Sites/WebComponentsPrototype components under Sites", () => {
    expect(
      componentNavItems(
        [
          { uri: "ds:s", name: "Tabs", tier: "Sites" },
          { uri: "ds:g", name: "Tabs", tier: "Sites/WebComponentsPrototype" },
          { uri: "ds:h", name: "List", tier: "Sites/WebComponentsPrototype" },
        ],
        (uri) => `/components/${uri}`,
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
});
