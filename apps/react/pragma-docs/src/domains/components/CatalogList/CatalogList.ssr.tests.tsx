/**
 * SSR posture: the catalog renders to static markup from a warm, complete
 * store with either filter treatment, read from the URL the same way the
 * client reads it — and a store that still has a next page renders the
 * loading state, never a partial list.
 */

import { renderToString } from "react-dom/server";
import type { FetchFunction } from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import { catalogPage } from "../__fixtures__/catalogPageHarness.js";
import catalogRecords from "../__fixtures__/catalogRecords.js";
import completeCatalogRecords from "../__fixtures__/completeCatalogRecords.js";

const createFetchSpy = () =>
  vi.fn(() => new Promise<never>(() => {})) as ReturnType<typeof vi.fn> &
    FetchFunction;

describe("CatalogList SSR", () => {
  it("renders every chip pressed, the thumbnails layout and one plain list by default", () => {
    const fetchFn = createFetchSpy();
    const html = renderToString(catalogPage(completeCatalogRecords, fetchFn));
    expect(html).toContain("<fieldset");
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(5);
    expect(html).not.toContain('aria-pressed="false"');
    expect(html).not.toContain('aria-label="Show all tiers"');
    expect(html).not.toContain(">Invert<");
    expect(html).toContain("catalog-layout-thumbnails");
    // No groups until the "By category" switch is on, and it renders off.
    expect(html).not.toContain("catalog-groups");
    expect(html).not.toContain("<details");
    expect(html).toMatch(/<input[^>]*id="catalog-by-category"[^>]*>/);
    expect(html).not.toMatch(/<input[^>]*id="catalog-by-category"[^>]*checked/);
    expect(html).toContain("ds catalog-item");
    expect(html).not.toContain("Load more");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("renders the URL's chip selection", () => {
    const fetchFn = createFetchSpy();
    const html = renderToString(
      catalogPage(completeCatalogRecords, fetchFn, {
        url: "/components?tiers=sites&layout=cards",
      }),
    );
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(4);
    expect(html).toContain('aria-label="Show all tiers"');
    expect(html).toContain(">Invert<");
    expect(html).toContain("catalog-layout-cards");
    expect(html).toContain("Quote");
    expect(html).not.toContain("Accordion");
  });

  it("renders the tabs with the URL's tier current", () => {
    const fetchFn = createFetchSpy();
    const html = renderToString(
      catalogPage(completeCatalogRecords, fetchFn, {
        url: "/components?filters=tabs&tier=sites",
      }),
    );
    expect(html).toContain("ds tabs");
    expect(html).toMatch(/aria-current="page"[^>]*>Sites</);
    expect(html).toContain("Quote");
    expect(html).not.toContain("Accordion");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("renders the loading state, not a partial list, before the last page", () => {
    const fetchFn = createFetchSpy();
    const html = renderToString(catalogPage(catalogRecords, fetchFn));
    expect(html).toContain("Loading the catalog…");
    expect(html).not.toContain("ds catalog-item");
  });

  it("renders the groups as open Pragma Accordion items with ?groups=category", () => {
    const fetchFn = createFetchSpy();
    const html = renderToString(
      catalogPage(completeCatalogRecords, fetchFn, {
        url: "/components?groups=category",
      }),
    );
    expect(html).toMatch(
      /<details[^>]*class="ds accordion-item catalog-group"[^>]*open=""/,
    );
    expect(html).toMatch(
      /<h6 aria-level="2" class="catalog-group-title">Actions<\/h6>/,
    );
    expect(html).toMatch(
      /<input[^>]*checked=""[^>]*id="catalog-by-category"|<input[^>]*id="catalog-by-category"[^>]*checked=""/,
    );
  });
});
