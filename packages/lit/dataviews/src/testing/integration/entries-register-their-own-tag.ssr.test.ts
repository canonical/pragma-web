import { describe, expect, it } from "vitest";

/** What loads each element's entry, and the one tag it registers, in order. */
const ENTRIES = [
  [() => import("../../lib/elements/DataViews/index.js"), "ds-data-views"],
  [
    () => import("../../lib/elements/DataTableSettingsMenu/index.js"),
    "ds-data-table-settings-menu",
  ],
  [
    () => import("../../lib/elements/DataViewsActionBar/index.js"),
    "ds-data-views-action-bar",
  ],
  [
    () => import("../../lib/elements/DataViewsFilters/index.js"),
    "ds-data-views-filters",
  ],
  [
    () => import("../../lib/elements/DataViewsPagination/index.js"),
    "ds-data-views-pagination",
  ],
  [
    () => import("../../lib/elements/DataViewsQueryBar/index.js"),
    "ds-data-views-query-bar",
  ],
  [
    () => import("../../lib/elements/DataViewsSavedViews/index.js"),
    "ds-data-views-saved-views",
  ],
  [
    () => import("../../lib/elements/DataViewsSearch/index.js"),
    "ds-data-views-search",
  ],
  [
    () => import("../../lib/elements/DataViewsSortPanel/index.js"),
    "ds-data-views-sort-panel",
  ],
  [
    () => import("../../lib/elements/DataViewsTable/index.js"),
    "ds-data-views-table",
  ],
] as const;

const listDefined = (): string[] =>
  ENTRIES.map(([, tag]) => tag).filter(
    (tag) => customElements.get(tag) !== undefined,
  );

describe("entries register their own tag", () => {
  it("registers nothing from the root, and one tag from each element's entry", async () => {
    await import("../../index.js");
    await import("../../lib/server/index.js");
    await import("../../lib/virtualization/index.js");
    expect(listDefined()).toEqual([]);

    for (const [at, [load]] of ENTRIES.entries()) {
      await load();
      expect(listDefined()).toEqual(
        ENTRIES.slice(0, at + 1).map(([, tag]) => tag),
      );
    }
  }, 60_000);
});
