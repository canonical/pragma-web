import { describe, expect, it } from "vitest";
import {
  type GoldenPage,
  goldenPages,
  reactGolden,
  spellFlatMarkup,
} from "../../../testing/index.js";
import { draw as drawFilters } from "../../lib/elements/DataViewsFilters/DataViewsFilters.server.js";
import { draw as drawPagination } from "../../lib/elements/DataViewsPagination/DataViewsPagination.server.js";
import { draw as drawQueryBar } from "../../lib/elements/DataViewsQueryBar/DataViewsQueryBar.server.js";

/** Each page as its story without scripts draws it, at an address. */
const DRAWN: Readonly<Record<GoldenPage, string>> = {
  filters: drawFilters("href", { query: goldenPages.filters }),
  pagination: drawPagination("href", { query: goldenPages.pagination }),
  queryBar: drawQueryBar("href", { query: goldenPages.queryBar }),
};

describe("a server sends the page React's sends", () => {
  it.each(Object.keys(DRAWN) as GoldenPage[])("%s", (name) => {
    expect(spellFlatMarkup(DRAWN[name])).toBe(
      spellFlatMarkup(reactGolden[name]),
    );
  });
});
