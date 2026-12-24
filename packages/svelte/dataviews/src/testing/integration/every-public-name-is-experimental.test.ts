import path from "node:path";
import { listUnmarkedNames } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";

/** The names one entry's barrel exports without the tag. */
const listUnmarked = (barrel: string): readonly string[] =>
  listUnmarkedNames(path.resolve(barrel), path.resolve("src/lib"));

describe("every public name is experimental", () => {
  it("tags every name ./kit and ./virtualization export", () => {
    expect(listUnmarked("src/lib/kit/index.ts")).toEqual([]);
    expect(listUnmarked("src/lib/virtualization/index.ts")).toEqual([]);
  });

  it("tags every name the root exports that the reader can read", () => {
    // The reader takes neither a Svelte file nor a declaration file, and a
    // component is one or the other: the ten are tagged, and read here as
    // untagged.
    expect(listUnmarked("src/lib/index.ts")).toEqual([
      "DataTableSettingsMenu",
      "DataViews",
      "DataViewsActionBar",
      "DataViewsFilters",
      "DataViewsPagination",
      "DataViewsQueryBar",
      "DataViewsSavedViews",
      "DataViewsSearch",
      "DataViewsSortPanel",
      "DataViewsTable",
    ]);
  });
});
