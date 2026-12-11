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
  within,
} from "@testing-library/react";
import type { ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { offlineContext } from "#lib/router";
import { catalogSearchSchema } from "../../domains/components/catalogFilters.js";
import { CATALOG_VARIANTS } from "../../domains/components/catalogVariants.js";
import { TIER_COOKIE } from "../ShellToolbar/preferences.js";
import { storyRoutes } from "../SiteNavigation/storyRoutes.js";
import SiteFrame from "./SiteFrame.js";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const routes: RouteMap = {
  ...storyRoutes,
  versioned: route({
    url: "/versioned",
    search: catalogSearchSchema,
    content: () => null,
    meta: { variants: CATALOG_VARIANTS },
  }),
  definitions: route({
    url: "/definitions",
    content: () => null,
    meta: {
      ...storyRoutes.definitions.meta,
      strip: { Controls: () => <span>Filters</span> },
    },
  }),
};

const frame = (
  url = "/",
  router = createRouter(routes, {
    adapter: createMemoryAdapter(url),
    context: offlineContext,
  }),
): ReactElement => (
  <RouterProvider router={router}>
    <SiteFrame>
      <h1>The page</h1>
    </SiteFrame>
  </RouterProvider>
);

const clearCookie = (name: string): void => {
  // biome-ignore lint/suspicious/noDocumentCookie: the preferences under test are cookies
  document.cookie = `${name}=; path=/; max-age=0`;
};

/** A toolbar menu's trigger, named by its label and current value. */
const trigger = (label: string): HTMLElement =>
  screen.getByRole("button", { name: new RegExp(`^${label}: `) });

/** The value a (server-rendered) toolbar menu's trigger shows. */
const shownValue = (host: ParentNode, label: string): string | undefined =>
  [...host.querySelectorAll(".shell-toolbar-menu > .trigger")]
    .find((element) => element.textContent?.startsWith(`${label}: `))
    ?.querySelector(".shell-toolbar-menu-value")?.textContent ?? undefined;

/** The option labels of a toolbar menu, in order, and the checked one. */
const menuOptions = (
  host: ParentNode,
  label: string,
): { labels: (string | null | undefined)[]; checked?: string | null } => {
  const menu = host.querySelector(`[role="menu"][aria-label="${label}"]`);
  const items = [...(menu?.querySelectorAll('[role="menuitem"]') ?? [])];
  return {
    labels: items.map((item) => item.querySelector(".label")?.textContent),
    checked: items
      .find((item) => item.querySelector('[data-checked="true"]'))
      ?.querySelector(".label")?.textContent,
  };
};

/** Opens a toolbar menu with a click and chooses an option by its label. */
const choose = async (label: string, option: string): Promise<void> => {
  await act(async () => {
    fireEvent.click(trigger(label));
  });
  const menu = screen.getByRole("menu", { name: label });
  await act(async () => {
    fireEvent.click(
      within(menu).getByRole("menuitem", {
        name: new RegExp(`^${option}(, selected)?$`),
      }),
    );
  });
};

describe("SiteFrame", () => {
  afterEach(() => {
    clearCookie(TIER_COOKIE);
    clearCookie("theme");
    document.documentElement.className = "";
  });

  it("server-renders the toolbar, not a breadcrumb, in the Sites context", () => {
    const host = document.createElement("div");
    host.innerHTML = renderToString(frame("/definitions"));
    const root = host.firstElementChild;
    expect(root).toHaveClass("site-frame", "site");
    expect(root).not.toHaveClass("docs");
    expect(root).not.toHaveClass("site-frame-baseline");
    expect(host.querySelector('nav[aria-label="Breadcrumb"]')).toBeNull();
    const strip = host.querySelector(".mode-strip");
    const context = strip?.querySelector('[data-slot="context"]');
    expect(context?.querySelector("label")?.textContent).toBe("Baseline grid");
    expect(shownValue(host, "Theme")).toBe("System");
    expect(shownValue(host, "Context")).toBe("Sites");
    expect(shownValue(host, "Version")).toBeUndefined();
    // The options join the menus after hydration.
    expect(menuOptions(host, "Theme")).toEqual({
      labels: [],
      checked: undefined,
    });
    // The route's own controls keep their socket.
    expect(strip?.querySelector('[data-slot="controls"]')?.textContent).toBe(
      "Filters",
    );
    const baseline = host.querySelector<HTMLInputElement>('[role="switch"]');
    expect(baseline?.checked).toBe(false);
  });

  it("switches the context class and the baseline grid from the toolbar", async () => {
    const { container } = render(frame());
    const root = container.firstElementChild;
    await choose("Context", "Documentation");
    expect(root).toHaveClass("docs");
    expect(root).not.toHaveClass("site");
    expect(document.cookie).toContain(`${TIER_COOKIE}=docs`);
    expect(trigger("Context")).toHaveAccessibleName("Context: Documentation");

    const baseline = screen.getByRole("switch", { name: "Baseline grid" });
    fireEvent.click(baseline);
    expect(baseline).toBeChecked();
    expect(root).toHaveClass("site-frame-baseline");
    fireEvent.click(baseline);
    expect(root).not.toHaveClass("site-frame-baseline");
  });

  it("sets and resets the theme from the toolbar", async () => {
    render(frame());
    expect(trigger("Theme")).toHaveAccessibleName("Theme: System");
    await choose("Theme", "Dark");
    expect(trigger("Theme")).toHaveAccessibleName("Theme: Dark");
    expect(document.documentElement).toHaveClass("dark");
    expect(document.cookie).toContain("theme=dark");
    await choose("Theme", "System");
    expect(trigger("Theme")).toHaveAccessibleName("Theme: System");
    expect(document.cookie).not.toContain("theme=");
  });

  it("shows the Version menu only on a page that declares variants", async () => {
    const { unmount } = render(frame("/definitions"));
    expect(screen.queryByRole("button", { name: /^Version: / })).toBeNull();
    unmount();

    render(frame("/versioned"));
    await act(async () => {
      fireEvent.click(trigger("Version"));
    });
    expect(menuOptions(document.body, "Version")).toEqual({
      labels: [
        "Thumbnails · chips",
        "Thumbnails · tabs",
        "List · chips",
        "List · tabs",
        "Cards · chips",
        "Cards · tabs",
      ],
      checked: "Thumbnails · chips",
    });
  });

  it("reads the selected version from the URL, the same on the server", () => {
    for (const [url, id] of [
      ["/versioned", "thumbnails-chips"],
      ["/versioned?layout=flat", "thumbnails-chips"],
      ["/versioned?layout=list&filters=tabs", "list-tabs"],
      ["/versioned?layout=cards", "cards-chips"],
      ["/versioned?filters=tabs", "thumbnails-tabs"],
      ["/versioned?layout=cards&filters=tabs&tier=sites", "cards-tabs"],
      ["/versioned?layout=nonsense&filters=nonsense", "thumbnails-chips"],
    ] as const) {
      const host = document.createElement("div");
      host.innerHTML = renderToString(frame(url));
      expect(shownValue(host, "Version")).toBe(
        CATALOG_VARIANTS.find((entry) => entry.id === id)?.label,
      );
    }
  });

  it("switches version through the URL, keeping the selection that still applies", async () => {
    const router = createRouter(routes, {
      adapter: createMemoryAdapter("/versioned?tiers=global,sites"),
      context: offlineContext,
    });
    render(frame("/versioned", router));
    const select = async (label: string): Promise<URLSearchParams> => {
      await choose("Version", label);
      return new URLSearchParams(router.getState().location.url.search);
    };

    const cardsChips = await select("Cards · chips");
    expect(cardsChips.get("layout")).toBe("cards");
    expect(cardsChips.get("filters")).toBe("chips");
    expect(cardsChips.get("tiers")).toBe("global,sites");
    expect(trigger("Version")).toHaveAccessibleName("Version: Cards · chips");

    const cardsTabs = await select("Cards · tabs");
    expect(cardsTabs.get("layout")).toBe("cards");
    expect(cardsTabs.get("filters")).toBe("tabs");
    expect(cardsTabs.has("tiers")).toBe(false);
    expect(trigger("Version")).toHaveAccessibleName("Version: Cards · tabs");

    const thumbnailsChips = await select("Thumbnails · chips");
    expect(thumbnailsChips.get("layout")).toBe("thumbnails");
    expect(thumbnailsChips.get("filters")).toBe("chips");
    expect(thumbnailsChips.has("tier")).toBe(false);
    expect(trigger("Version")).toHaveAccessibleName(
      "Version: Thumbnails · chips",
    );
    expect(router.getState().location.pathname).toBe("/versioned");
  });
  it("defaults to the Sites context on the server and ignores a stale Documentation choice", async () => {
    const html = renderToString(frame("/definitions"));
    const host = document.createElement("div");
    host.innerHTML = html;
    expect(host.firstElementChild).toHaveClass("site-frame", "site");
    expect(shownValue(host, "Context")).toBe("Sites");

    // A choice stored under the old cookie name, while Documentation was the default.
    // biome-ignore lint/suspicious/noDocumentCookie: the stored preference under test
    document.cookie = "prism-context=docs; path=/";
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    const onRecoverableError = vi.fn();
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, frame("/definitions"), {
        onRecoverableError,
      });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.firstElementChild).toHaveClass("site");
    expect(trigger("Context")).toHaveAccessibleName("Context: Sites");
    expect(menuOptions(document.body, "Context")).toEqual({
      labels: ["Sites", "Documentation", "Applications"],
      checked: "Sites",
    });

    clearCookie("prism-context");
    await act(async () => root?.unmount());
    container.remove();
  });

  it("keeps one toolbar menu open, closes it on navigation, and keeps the keyboard in it", async () => {
    const router = createRouter(routes, {
      adapter: createMemoryAdapter("/definitions"),
      context: offlineContext,
    });
    render(frame("/definitions", router));
    await act(async () => {
      fireEvent.click(trigger("Theme"));
    });
    expect(trigger("Theme")).toHaveAttribute("aria-expanded", "true");

    await act(async () => {
      router.navigate("versioned");
    });
    expect(trigger("Theme")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryAllByRole("menu")).toHaveLength(0);

    // Opening a second menu closes the first, and a menu used before leaves
    // no roving item behind.
    await choose("Context", "Applications");
    await act(async () => {
      fireEvent.click(trigger("Theme"));
    });
    const version = trigger("Version");
    version.focus();
    await act(async () => {
      fireEvent.keyDown(version, { key: "ArrowDown" });
    });
    expect(trigger("Theme")).toHaveAttribute("aria-expanded", "false");
    expect(version).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("menu", { name: "Version" });
    const [first, second] = within(menu).getAllByRole("menuitem");
    // Pragma's menu looks for the roving item in the whole document, so
    // only the open menu lists items.
    expect(document.querySelectorAll('[role="menuitem"]').length).toBe(
      within(menu).getAllByRole("menuitem").length,
    );
    await waitFor(() => expect(first).toHaveFocus());

    await act(async () => {
      fireEvent.keyDown(first as HTMLElement, { key: "ArrowDown" });
    });
    await waitFor(() => expect(second).toHaveFocus());
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(second).toHaveFocus();
  });

  it("applies stored choices after hydration without a mismatch", async () => {
    const html = renderToString(frame());
    // biome-ignore lint/suspicious/noDocumentCookie: the stored preferences under test
    document.cookie = `${TIER_COOKIE}=app; path=/`;
    // biome-ignore lint/suspicious/noDocumentCookie: the stored preferences under test
    document.cookie = "theme=dark; path=/";
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    expect(container.firstElementChild).toHaveClass("site");

    const onRecoverableError = vi.fn();
    const consoleError = vi.spyOn(console, "error");
    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, frame(), { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    expect(container.firstElementChild).toHaveClass("app");
    expect(trigger("Context")).toHaveAccessibleName("Context: Applications");
    expect(trigger("Theme")).toHaveAccessibleName("Theme: Dark");
    expect(menuOptions(document.body, "Theme").checked).toBe("Dark");

    consoleError.mockRestore();
    await act(async () => root?.unmount());
    container.remove();
  });
});
