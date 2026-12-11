/**
 * CatalogItem through the real page fan-out: the entry's link address is
 * the router's own render of `componentEntity` (percent-encoded URI
 * segment — the D31 pin in `routeQueries.tests.ts` holds it equal to
 * `resolveChipHref`), no summary excerpt and no tier label, one screenshot
 * tile per theme, and the name alone in the list layout.
 */

import { render, screen, within } from "@testing-library/react";
import type { FetchFunction } from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import { catalogPage } from "../__fixtures__/catalogPageHarness.js";
import completeCatalogRecords from "../__fixtures__/completeCatalogRecords.js";
import CatalogItemPreview from "./CatalogItemPreview.js";

const createFetchSpy = () =>
  vi.fn(() => new Promise<never>(() => {})) as ReturnType<typeof vi.fn> &
    FetchFunction;

describe("CatalogItem", () => {
  it("links each entry to its entity page with a screenshot and name only", () => {
    const fetchFn = createFetchSpy();
    render(catalogPage(completeCatalogRecords, fetchFn));

    const buttonLink = screen.getByRole("link", { name: "Button" });
    expect(buttonLink.getAttribute("href")).toBe(
      "/components/ds%3Aglobal.component.button",
    );
    const entry = buttonLink.closest("li");
    if (!entry) throw new Error("the Button link is not in an entry");
    expect(entry.className).toContain("ds catalog-item");
    expect(within(entry).getAllByRole("link")).toEqual([buttonLink]);
    // No summary excerpt, no tier label: the name is the entry's only text.
    expect(entry.querySelector(".catalog-item-summary")).toBeNull();
    expect(entry.querySelector(".catalog-item-name")?.textContent).toBe(
      "Button",
    );
    // Light and dark tiles; the label names no theme.
    expect(
      within(entry).getAllByRole("img", {
        name: "Button component screenshot",
      }),
    ).toHaveLength(2);
    // An entry with no capture in either theme says so, once.
    const blogCard = screen
      .getByRole("link", { name: "BlogCard" })
      .closest("li");
    expect(blogCard?.querySelectorAll(".catalog-item-preview")).toHaveLength(1);
    expect(blogCard?.textContent).toContain("Preview unavailable");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("shows the name only, as a link, in the list layout", () => {
    const fetchFn = createFetchSpy();
    render(
      catalogPage(completeCatalogRecords, fetchFn, {
        url: "/components?layout=list",
      }),
    );
    const entry = screen.getByRole("link", { name: "Button" }).closest("li");
    expect(entry?.textContent).toBe("Button");
    expect(entry?.querySelector(".catalog-item-preview")).toBeNull();
    expect(entry?.querySelector("h3")).toBeNull();
  });

  it("shows Preview unavailable in dark, never the light capture, when only light exists", () => {
    const { container } = render(
      <CatalogItemPreview
        curie="ds:apps_launchpad.component.markdown_editor"
        title="MarkdownEditor"
      />,
    );
    const light = container.querySelector(".catalog-item-preview-light");
    const dark = container.querySelector(".catalog-item-preview-dark");
    expect(light?.getAttribute("role")).toBe("img");
    expect(light?.getAttribute("style")).toContain("background-image");
    expect(dark?.getAttribute("role")).toBeNull();
    expect(dark?.getAttribute("style")).toBeNull();
    expect(dark?.textContent).toBe("Preview unavailable");
  });
});
