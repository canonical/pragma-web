import {
  createMemoryAdapter,
  createRouter,
  type RouteMap,
  route,
} from "@canonical/router-core";
import { RouterProvider } from "@canonical/router-react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { offlineContext } from "#lib/router";
import { storyRoutes } from "../SiteNavigation/storyRoutes.js";
import SiteFrame from "./SiteFrame.js";

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const routes: RouteMap = {
  ...storyRoutes,
  definitions: route({
    url: "/definitions",
    content: () => null,
    meta: {
      ...storyRoutes.definitions.meta,
      strip: { Controls: () => <span>Filters</span> },
    },
  }),
};

const frame = (url = "/"): ReactElement => (
  <RouterProvider
    router={createRouter(routes, {
      adapter: createMemoryAdapter(url),
      context: offlineContext,
    })}
  >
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
    clearCookie("prism-context");
    clearCookie("theme");
    document.documentElement.className = "";
  });

  it("server-renders the toolbar, not a breadcrumb, in the Documentation context", () => {
    const host = document.createElement("div");
    host.innerHTML = renderToString(frame("/definitions"));
    const root = host.firstElementChild;
    expect(root).toHaveClass("site-frame", "docs");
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
      target: { value: "site" },
    });
    expect(root).toHaveClass("site");
    expect(root).not.toHaveClass("docs");
    expect(document.cookie).toContain("prism-context=site");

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

  it("applies stored choices after hydration without a mismatch", async () => {
    const html = renderToString(frame());
    // biome-ignore lint/suspicious/noDocumentCookie: the stored preferences under test
    document.cookie = "prism-context=app; path=/";
    // biome-ignore lint/suspicious/noDocumentCookie: the stored preferences under test
    document.cookie = "theme=dark; path=/";
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    expect(container.firstElementChild).toHaveClass("docs");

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
