/**
 * SSR posture: catalog entries render to static markup from a warm store —
 * anchors carry their entity hrefs in the raw HTML (what the e2e asserts
 * through the real HTTP pipeline), with both theme tiles in the markup.
 */

import { renderToString } from "react-dom/server";
import type { FetchFunction } from "relay-runtime";
import { describe, expect, it, vi } from "vitest";
import { catalogPage } from "../__fixtures__/catalogPageHarness.js";
import completeCatalogRecords from "../__fixtures__/completeCatalogRecords.js";

const createFetchSpy = () =>
  vi.fn(() => new Promise<never>(() => {})) as ReturnType<typeof vi.fn> &
    FetchFunction;

describe("CatalogItem SSR", () => {
  it("renders entry anchors with encoded entity hrefs and both theme tiles", () => {
    const fetchFn = createFetchSpy();
    const html = renderToString(catalogPage(completeCatalogRecords, fetchFn));
    expect(html).toContain("ds catalog-item");
    expect(html).toContain(
      'href="/components/ds%3Aglobal.component.accordion"',
    );
    expect(html).toContain("catalog-item-preview-light");
    expect(html).toContain("catalog-item-preview-dark");
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
