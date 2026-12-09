import { createMemoryAdapter, createRouter } from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { RelayEnvironmentProvider } from "react-relay";
import type { FetchFunction } from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import { createTestEnvironment } from "#testing";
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

const at = (url: string, fetchFn?: FetchFunction) => {
  const router = createRouter(appRoutes, {
    adapter: createMemoryAdapter(url),
    notFound: notFoundRoute,
    context: { environment: createTestEnvironment() },
  });
  const tree = (): ReactElement => (
    <RelayEnvironmentProvider environment={createTestEnvironment({ fetchFn })}>
      <RouterProvider router={router}>
        <SiteNavigation />
      </RouterProvider>
    </RelayEnvironmentProvider>
  );
  return { router, tree };
};

describe("SiteNavigation", () => {
  const sections = (root: ParentNode, state: "open" | "closed") =>
    [...root.querySelectorAll(`.site-navigation-${state} a`)].map((link) => [
      link.textContent,
      link.getAttribute("aria-expanded"),
      link.getAttribute("aria-keyshortcuts"),
    ]);

  it("server-renders one open section, from the route, and the rest closed", () => {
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
    expect(sections(host, "open")).toEqual([["Home", "true", "1"]]);
    // Every other section is a closed header in the same landmark.
    expect(sections(lenses, "closed")).toEqual([
      ["Components", "false", "2"],
      ["Definitions", "false", "3"],
      ["Standards", "false", "4"],
      ["Journeys", "false", "5"],
      ["Guides", "false", "6"],
    ]);
    // No key hints are drawn; the keys stay in aria-keyshortcuts.
    expect(
      host.querySelector("kbd:not(.prism-command-palette-shortcut)"),
    ).toBeNull();
    expect(within(lenses).queryByText("Component index")).toBeNull();
    expect(screen.getByRole("link", { name: "Playground" })).toHaveAttribute(
      "href",
      "/playground",
    );
    expect(screen.getByRole("link", { name: "Demo sign-in" })).toHaveAttribute(
      "href",
      "/account?auth=1",
    );
    // The theme lives in the frame's toolbar, not the navigation.
    expect(screen.queryByRole("combobox")).toBeNull();
    host.remove();
  });

  it("opens Components on its pages, with the tiers and their components", async () => {
    const fetchFn = vi.fn(() => Promise.resolve(componentPage));
    const { container } = render(
      at(BUTTON, fetchFn as unknown as FetchFunction).tree(),
    );
    expect(sections(container, "open")).toEqual([["Components", "true", "2"]]);
    const header = container.querySelector(".site-navigation-open a");
    // Before the index arrives the open header stands for the page.
    expect(header).toHaveAttribute("aria-current", "true");
    expect(header?.closest(".side-navigation-item")).toHaveAttribute(
      "data-active",
    );

    const lenses = screen.getByRole("navigation", { name: "Lenses" });
    const button = await within(lenses).findByRole("link", { name: "Button" });
    expect(button).toHaveAttribute("href", BUTTON);
    expect(button).toHaveAttribute("aria-current", "page");
    expect(header).toHaveAttribute("aria-current", "true");
    expect(
      within(lenses).getByRole("link", { name: "All components" }),
    ).toHaveAttribute("href", "/components#lens-components-title");
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [open, closed] = container.querySelectorAll(".side-navigation-group");
    expect(
      [...open.querySelectorAll(".row")].map((row) => row.textContent),
    ).toEqual([
      "Components",
      "All components",
      "Global",
      "Accordion",
      "Button",
      "Apps",
      "SideNavigation",
    ]);
    expect(
      [...closed.querySelectorAll(".row")].map((row) => row.textContent),
    ).toEqual(["Home", "Definitions", "Standards", "Journeys", "Guides"]);
    expect(
      container.querySelectorAll(".site-navigation-tier .row a"),
    ).toHaveLength(0);
  });

  it("opens a lens's section on its other pages, without the component index", () => {
    const fetchFn = vi.fn(() => Promise.resolve(componentPage));
    const { container } = render(
      at(
        "/standards/cs%3Areact.component.link_component",
        fetchFn as unknown as FetchFunction,
      ).tree(),
    );
    expect(sections(container, "open")).toEqual([["Standards", "true", "4"]]);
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
  it("lists the documented tiers in their order, each followed by its components by name", () => {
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
      },
      { label: "Accordion", url: "/components/ds:a" },
      { label: "Tabs", url: "/components/ds:b" },
      { key: "tier-apps", label: "Apps", className: "site-navigation-tier" },
      { label: "ds:c", url: "/components/ds:c" },
    ]);
  });
});
