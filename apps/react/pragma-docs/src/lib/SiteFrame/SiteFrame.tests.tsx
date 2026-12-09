import {
  createMemoryAdapter,
  createRouter,
  type RouteMap,
  route,
} from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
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
    expect(strip?.querySelector('[data-slot="context"]')?.textContent).toBe(
      "Baseline gridThemeSystemLightDarkContextSitesDocumentationApplications",
    );
    // The route's own controls keep their socket.
    expect(strip?.querySelector('[data-slot="controls"]')?.textContent).toBe(
      "Filters",
    );
    const baseline = host.querySelector<HTMLInputElement>('[role="switch"]');
    expect(baseline?.checked).toBe(false);
  });

  it("switches the context class and the baseline grid from the toolbar", () => {
    const { container } = render(frame());
    const root = container.firstElementChild;
    fireEvent.change(screen.getByRole("combobox", { name: "Context" }), {
      target: { value: "docs" },
    });
    expect(root).toHaveClass("docs");
    expect(root).not.toHaveClass("site");
    expect(document.cookie).toContain(`${TIER_COOKIE}=docs`);

    const baseline = screen.getByRole("switch", { name: "Baseline grid" });
    fireEvent.click(baseline);
    expect(baseline).toBeChecked();
    expect(root).toHaveClass("site-frame-baseline");
    fireEvent.click(baseline);
    expect(root).not.toHaveClass("site-frame-baseline");
  });

  it("sets and resets the theme from the toolbar", () => {
    render(frame());
    const theme = screen.getByRole("combobox", { name: "Theme" });
    expect(theme).toHaveValue("system");
    fireEvent.change(theme, { target: { value: "dark" } });
    expect(theme).toHaveValue("dark");
    expect(document.documentElement).toHaveClass("dark");
    expect(document.cookie).toContain("theme=dark");
    fireEvent.change(theme, { target: { value: "system" } });
    expect(theme).toHaveValue("system");
    expect(document.cookie).not.toContain("theme=");
  });

  it("shows the Version select only on a page that declares variants", () => {
    const { unmount } = render(frame("/definitions"));
    expect(screen.queryByRole("combobox", { name: "Version" })).toBeNull();
    unmount();

    render(frame("/versioned"));
    const version = screen.getByRole("combobox", { name: "Version" });
    expect(
      within(version)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual([
      "Thumbnails · chips",
      "Thumbnails · tabs",
      "List · chips",
      "List · tabs",
      "Cards · chips",
      "Cards · tabs",
    ]);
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
      expect(
        host.querySelector<HTMLSelectElement>("select#shell-toolbar-version")
          ?.value,
      ).toBe(id);
    }
  });

  it("switches version through the URL, keeping the selection that still applies", async () => {
    const router = createRouter(routes, {
      adapter: createMemoryAdapter("/versioned?tiers=global,sites"),
      context: offlineContext,
    });
    render(frame("/versioned", router));
    const version = screen.getByRole("combobox", { name: "Version" });
    const choose = async (id: string): Promise<URLSearchParams> => {
      await act(async () => {
        fireEvent.change(version, { target: { value: id } });
      });
      return new URLSearchParams(router.getState().location.url.search);
    };

    const cardsChips = await choose("cards-chips");
    expect(cardsChips.get("layout")).toBe("cards");
    expect(cardsChips.get("filters")).toBe("chips");
    expect(cardsChips.get("tiers")).toBe("global,sites");
    expect(version).toHaveValue("cards-chips");

    const cardsTabs = await choose("cards-tabs");
    expect(cardsTabs.get("layout")).toBe("cards");
    expect(cardsTabs.get("filters")).toBe("tabs");
    expect(cardsTabs.has("tiers")).toBe(false);
    expect(version).toHaveValue("cards-tabs");

    const thumbnailsChips = await choose("thumbnails-chips");
    expect(thumbnailsChips.get("layout")).toBe("thumbnails");
    expect(thumbnailsChips.get("filters")).toBe("chips");
    expect(thumbnailsChips.has("tier")).toBe(false);
    expect(version).toHaveValue("thumbnails-chips");
    expect(router.getState().location.pathname).toBe("/versioned");
  });
  it("defaults to the Sites context on the server and ignores a stale Documentation choice", async () => {
    const html = renderToString(frame("/definitions"));
    const host = document.createElement("div");
    host.innerHTML = html;
    expect(host.firstElementChild).toHaveClass("site-frame", "site");
    const context = host.querySelector<HTMLSelectElement>(
      "select#shell-toolbar-context",
    );
    expect(
      [...(context?.options ?? [])].map((option) => option.textContent),
    ).toEqual(["Sites", "Documentation", "Applications"]);
    expect(context?.value).toBe("site");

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
    expect(screen.getByRole("combobox", { name: "Context" })).toHaveValue(
      "site",
    );

    clearCookie("prism-context");
    await act(async () => root?.unmount());
    container.remove();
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
    expect(screen.getByRole("combobox", { name: "Context" })).toHaveValue(
      "app",
    );
    expect(screen.getByRole("combobox", { name: "Theme" })).toHaveValue("dark");

    consoleError.mockRestore();
    await act(async () => root?.unmount());
    container.remove();
  });
});
