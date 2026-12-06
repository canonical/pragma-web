import {
  createMemoryAdapter,
  createRouter,
  type RouteMap,
  route,
} from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it } from "vitest";
import setCookie from "../../testing/setCookie.js";
import {
  notFoundRoute,
  SiteOutlet,
  siteRoutes,
} from "../../testing/siteRoutes.js";
import Navigation from "./Navigation.js";

function renderSite(url: string) {
  const router = createRouter(siteRoutes, {
    adapter: createMemoryAdapter(url),
    notFound: notFoundRoute,
  });

  render(
    <RouterProvider router={router}>
      <SiteOutlet />
    </RouterProvider>,
  );

  return router;
}

const link = (name: string) => screen.getByRole("link", { name });

describe("Navigation", () => {
  it("lists the lenses of the route table in their order, with their labels and shortcuts", async () => {
    renderSite("/plain");
    await screen.findByRole("heading", { name: "Plain" });

    const items = screen
      .getByRole("navigation", { name: "Lenses" })
      .querySelectorAll("a");

    expect([...items].map((item) => item.getAttribute("href"))).toEqual([
      "/",
      "/components",
      "/standards",
    ]);
    expect(link("Components").getAttribute("aria-keyshortcuts")).toBe("2");
    expect(link("Code standards").hasAttribute("aria-keyshortcuts")).toBe(
      false,
    );
    expect(screen.queryByRole("link", { current: true })).toBeNull();
  });

  it("marks a lens as the page on its list route", async () => {
    renderSite("/components");
    await screen.findByRole("heading", { name: "Components" });

    expect(link("Components").getAttribute("aria-current")).toBe("page");
    expect(link("Home").hasAttribute("aria-current")).toBe(false);
  });

  it("marks the lens an item page names in meta.lensOf", async () => {
    renderSite("/components/ds:Button");
    await screen.findByRole("heading", { name: "Component ds:Button" });

    expect(link("Components").getAttribute("aria-current")).toBe("true");
  });

  it("keeps the frame mounted and moves the mark as the reader navigates", async () => {
    const router = renderSite("/components");
    await screen.findByRole("heading", { name: "Components" });
    const navigation = screen.getByRole("navigation", { name: "Lenses" });
    const page = screen.getByRole("main");

    await act(async () => {
      router.navigate("component", { params: { uri: "ds:Card" } });
    });
    await screen.findByRole("heading", { name: "Component ds:Card" });

    expect(screen.getByRole("navigation", { name: "Lenses" })).toBe(navigation);
    expect(screen.getByRole("main")).toBe(page);
    expect(link("Components").getAttribute("aria-current")).toBe("true");

    await act(async () => {
      router.navigate("standards");
    });
    await screen.findByRole("heading", { name: "Standards" });

    expect(screen.getByRole("navigation", { name: "Lenses" })).toBe(navigation);
    expect(link("Code standards").getAttribute("aria-current")).toBe("page");
    expect(link("Components").hasAttribute("aria-current")).toBe(false);
  });

  it("opens a lens on its shortcut, but not while the reader types", async () => {
    renderSite("/plain");
    await screen.findByRole("heading", { name: "Plain" });

    const input = document.createElement("input");
    document.body.append(input);
    fireEvent.keyDown(input, { key: "2" });
    fireEvent.keyDown(document, { key: "2", ctrlKey: true });
    expect(screen.queryByRole("heading", { name: "Components" })).toBeNull();
    input.remove();

    fireEvent.keyDown(document, { key: "2" });
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Components" })).toBeTruthy();
    });
  });

  it("takes a colon inside a segment as a literal", () => {
    const router = createRouter(
      {
        a: route({
          url: "/a:b",
          content: () => null,
          meta: { lens: { label: "A", order: 1 } },
        }),
      },
      { adapter: createMemoryAdapter("/a:b") },
    );

    render(
      <RouterProvider router={router}>
        <Navigation />
      </RouterProvider>,
    );

    expect(link("A").getAttribute("href")).toBe("/a:b");
  });

  it("draws a lens's icon before its label", async () => {
    renderSite("/plain");
    await screen.findByRole("heading", { name: "Plain" });

    expect(
      link("Components").querySelector('[data-icon="components"]'),
    ).not.toBeNull();
  });

  it("leaves the keys alone when the reader turned shortcuts off", async () => {
    setCookie("shortcuts", "off");
    renderSite("/plain");
    await screen.findByRole("heading", { name: "Plain" });

    fireEvent.keyDown(document, { key: "2" });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByRole("heading", { name: "Components" })).toBeNull();
    setCookie("shortcuts", undefined);
  });

  it.each([
    [
      "a malformed meta.lens",
      {
        a: route({
          url: "/a",
          content: () => null,
          meta: { lens: { label: "A" } },
        }),
      },
      'route "a" has a meta.lens without a label and an order',
    ],
    [
      "a lens without a finite order",
      {
        a: route({
          url: "/a",
          content: () => null,
          meta: { lens: { label: "A", order: Number.NaN } },
        }),
      },
      'route "a" has a meta.lens without a label and an order',
    ],
    [
      "a lens with params",
      {
        d: route({
          url: "/d/:id",
          content: () => null,
          meta: { lens: { label: "D", order: 1 } },
        }),
      },
      'lens "d" takes params',
    ],
    [
      "a lens behind a wildcard",
      {
        w: route({
          url: "/w/*",
          content: () => null,
          meta: { lens: { label: "W", order: 1 } },
        }),
      },
      'lens "w" takes params',
    ],
    [
      "two lenses in one place",
      {
        a: route({
          url: "/a",
          content: () => null,
          meta: { lens: { label: "A", order: 1 } },
        }),
        b: route({
          url: "/b",
          content: () => null,
          meta: { lens: { label: "B", order: 1 } },
        }),
      },
      'lenses "a" and "b" share the order 1',
    ],
    [
      "a shortcut claimed twice",
      {
        a: route({
          url: "/a",
          content: () => null,
          meta: { lens: { label: "A", order: 1, shortcut: "1" } },
        }),
        b: route({
          url: "/b",
          content: () => null,
          meta: { lens: { label: "B", order: 2, shortcut: "1" } },
        }),
      },
      'shortcut "1" is claimed by both "a" and "b"',
    ],
    [
      "the palette's key",
      {
        a: route({
          url: "/a",
          content: () => null,
          meta: { lens: { label: "A", order: 1, shortcut: "/" } },
        }),
      },
      'lens "a" claims "/"',
    ],
    [
      "a lensOf that names no lens",
      {
        a: route({
          url: "/a",
          content: () => null,
          meta: { lens: { label: "A", order: 1 } },
        }),
        b: route({
          url: "/b",
          content: () => null,
          meta: { lensOf: "nowhere" },
        }),
      },
      'route "b" names "nowhere" in meta.lensOf, which is not a lens',
    ],
  ] as [string, RouteMap, string][])("rejects %s", (_case, routes, message) => {
    const router = createRouter(routes, {
      adapter: createMemoryAdapter("/plain"),
    });

    expect(() =>
      render(
        <RouterProvider router={router}>
          <Navigation />
        </RouterProvider>,
      ),
    ).toThrow(message);
  });
});
