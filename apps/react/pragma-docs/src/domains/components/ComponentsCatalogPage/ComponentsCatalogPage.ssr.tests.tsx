/**
 * SSR posture for the whole catalog page: a warm, complete store renders
 * the lens marker, the filter and the entries to static markup — no
 * fetch, no client JS. The dev-server e2e asserts the same page through
 * the real HTTP pipeline; this is the fast in-process twin.
 */

import { renderToString } from "react-dom/server";
import type { FetchFunction } from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import { catalogPage } from "../__fixtures__/catalogPageHarness.js";
import completeCatalogRecords from "../__fixtures__/completeCatalogRecords.js";

const createFetchSpy = () =>
  vi.fn(() => new Promise<never>(() => {})) as ReturnType<typeof vi.fn> &
    FetchFunction;

describe("ComponentsCatalogPage SSR", () => {
  it("renders the lens marker, the filter and the entries", () => {
    const fetchFn = createFetchSpy();
    const html = renderToString(catalogPage(completeCatalogRecords, fetchFn));
    expect(html).toContain('id="lens-components-title"');
    // The header's reading lane introduces the five tiers.
    expect(html).toContain("catalog-introduction");
    expect(html).toContain("grouped into tiers");
    expect(html).toContain('aria-label="Filter by tier"');
    expect(html).toContain("Accordion");
    expect(html).not.toContain("BackLink");
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
