/**
 * CatalogItem through the real page fan-out: the entry's link address is
 * the router's own render of `componentEntity` (percent-encoded URI
 * segment — the D31 pin in `routeQueries.tests.ts` holds it equal to
 * `resolveChipHref`), the summary as a plain-text teaser, no tier label,
 * and one screenshot tile per theme.
 */

import { render, screen, within } from "@testing-library/react";
import type { FetchFunction } from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import { catalogPage } from "../__fixtures__/catalogPageHarness.js";
import completeCatalogRecords, {
  withSummary,
} from "../__fixtures__/completeCatalogRecords.js";
import CatalogItemPreview from "./CatalogItemPreview.js";
import toTeaser from "./toTeaser.js";

const createFetchSpy = () =>
  vi.fn(() => new Promise<never>(() => {})) as ReturnType<typeof vi.fn> &
    FetchFunction;

describe("CatalogItem", () => {
  it("links each entry to its entity page with a plain-text teaser and no tier label", () => {
    const fetchFn = createFetchSpy();
    render(
      catalogPage(
        withSummary(
          completeCatalogRecords,
          "https://ds.canonical.com/global.component.button",
          "The **Button** triggers actions.\n\nreference: [https://github.com/canonical/design-system/discussions/8](https://github.com/canonical/design-system/discussions/8)",
        ),
        fetchFn,
      ),
    );

    const buttonLink = screen.getByRole("link", { name: "Button" });
    expect(buttonLink.getAttribute("href")).toBe(
      "/components/ds%3Aglobal.component.button",
    );
    const entry = buttonLink.closest("li");
    if (!entry) throw new Error("the Button link is not in an entry");
    expect(entry.className).toContain("ds catalog-item");
    // One link per entry: the summary's Markdown link is text, not a link.
    expect(within(entry).getAllByRole("link")).toEqual([buttonLink]);
    expect(entry.querySelector(".catalog-item-summary")?.textContent).toBe(
      "The Button triggers actions. reference: https://github.com/canonical/design-system/discussions/8",
    );
    // No per-entry tier label.
    expect(entry.textContent).not.toContain("Global");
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

describe("toTeaser", () => {
  it("strips Markdown to plain text and cuts long text at a word", () => {
    expect(
      toTeaser(
        "The **UserAvatar** is `used`.\n\n**Main Use Cases:**\n\n- **Profile:** Display it.",
      ),
    ).toBe("The UserAvatar is used. Main Use Cases: Profile: Display it.");
    const long = toTeaser("word ".repeat(100));
    expect(long.endsWith("word…")).toBe(true);
    expect(long.length).toBeLessThanOrEqual(281);
  });
});
