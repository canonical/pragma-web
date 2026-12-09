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
import { componentNavGroup } from "./componentNavigation.js";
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
  it("server-renders Pragma's SideNavigation with the lenses and utilities", () => {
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
    expect(home).toHaveAttribute("aria-keyshortcuts", "1");
    expect(home.closest(".side-navigation-item")).toHaveAttribute(
      "data-active",
    );
    expect(
      within(lenses)
        .getAllByRole("link")
        .map((link) => link.getAttribute("aria-label")),
    ).toEqual([
      "Home",
      "Components",
      "Definitions",
      "Standards",
      "Journeys",
      "Guides",
    ]);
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

  it("lists the component index in the Components lens and marks the page", async () => {
    const fetchFn = vi.fn(() => Promise.resolve(componentPage));
    render(at(BUTTON, fetchFn as unknown as FetchFunction).tree());
    const lenses = screen.getByRole("navigation", { name: "Lenses" });
    const components = within(lenses).getByRole("link", { name: "Components" });
    // Before the index arrives the lens row stands for the page.
    expect(components).toHaveAttribute("aria-current", "true");

    const button = await within(lenses).findByRole("link", { name: "Button" });
    expect(button).toHaveAttribute("href", BUTTON);
    expect(button).toHaveAttribute("aria-current", "page");
    expect(components).toHaveAttribute("aria-current", "true");
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(within(lenses).getByText("Component index")).toBeInTheDocument();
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

describe("componentNavGroup", () => {
  it("groups the documented tiers in their order, each sorted by name", () => {
    const [group] = componentNavGroup(
      [
        { uri: "ds:b", name: "Tabs", tier: "Global" },
        { uri: "ds:c", name: null, tier: "Apps" },
        { uri: "ds:a", name: "Accordion", tier: "Global" },
        { uri: "ds:d", name: "Instance", tier: "Apps/LXD" },
        { uri: "ds:e", name: "Loose", tier: "Untiered" },
      ],
      (uri) => `/components/${uri}`,
    );
    expect(group.label).toBe("Component index");
    expect(group.items).toEqual([
      {
        key: "Global",
        label: "Global",
        items: [
          { label: "Accordion", url: "/components/ds:a" },
          { label: "Tabs", url: "/components/ds:b" },
        ],
      },
      {
        key: "Apps",
        label: "Apps",
        items: [{ label: "ds:c", url: "/components/ds:c" }],
      },
    ]);
  });
});
