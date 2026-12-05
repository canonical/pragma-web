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
  it("lists the named lenses in order, with their labels and shortcuts", async () => {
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

  it("rejects a name that is not a lens, and a shortcut claimed twice", () => {
    const routes: RouteMap = {
      a: route({
        url: "/a",
        content: () => null,
        meta: { lens: { label: "A", shortcut: "1" } },
      }),
      b: route({
        url: "/b",
        content: () => null,
        meta: { lens: { label: "B", shortcut: "1" } },
      }),
      c: route({ url: "/c", content: () => null }),
      d: route({
        url: "/d/:id",
        content: () => null,
        meta: { lens: { label: "D" } },
      }),
    };
    const router = createRouter(routes, {
      adapter: createMemoryAdapter("/a"),
    });
    const renderItems = (items: readonly string[]) =>
      render(
        <RouterProvider router={router}>
          <Navigation items={items as never} />
        </RouterProvider>,
      );

    expect(() => renderItems(["c"])).toThrow('route "c" is not a lens');
    expect(() => renderItems(["d"])).toThrow('lens "d" takes params');
    expect(() => renderItems(["a", "b"])).toThrow(
      'shortcut "1" is claimed by both "a" and "b"',
    );
  });
});
