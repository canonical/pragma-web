import { describe, expect, it } from "vitest";

const TAGS = [
  "ds-data-views",
  "ds-data-views-pagination",
  "ds-data-views-search",
  "ds-data-views-table",
];

const listDefined = (): string[] =>
  TAGS.filter((tag) => customElements.get(tag) !== undefined);

describe("entries register their own tag", () => {
  it("registers nothing from the root, and one tag from each element's entry", async () => {
    await import("../../index.js");
    await import("../../lib/server/index.js");
    expect(listDefined()).toEqual([]);

    await import("../../lib/elements/DataViews/index.js");
    expect(listDefined()).toEqual(["ds-data-views"]);

    await import("../../lib/elements/DataViewsPagination/index.js");
    expect(listDefined()).toEqual([
      "ds-data-views",
      "ds-data-views-pagination",
    ]);

    await import("../../lib/elements/DataViewsSearch/index.js");
    expect(listDefined()).toEqual([
      "ds-data-views",
      "ds-data-views-pagination",
      "ds-data-views-search",
    ]);

    await import("../../lib/elements/DataViewsTable/index.js");
    expect(listDefined()).toEqual(TAGS);
  }, 60_000);
});
