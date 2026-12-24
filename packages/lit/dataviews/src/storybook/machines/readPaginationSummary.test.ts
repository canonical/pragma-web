import { html } from "lit";
import { describe, expect, it } from "vitest";
import { createStoryProvider, drawPage } from "../../../testing/index.js";
import "../../lib/elements/DataViewsFilters/index.js";
import "../../lib/elements/DataViewsPagination/index.js";
import queryDeep from "../queryDeep.js";
import readPaginationSummary from "./readPaginationSummary.js";

describe("readPaginationSummary", () => {
  it("finds the summary inside the pagination's navigation, past the filters' own status", () => {
    const provider = createStoryProvider();
    const page = drawPage(
      html`<ds-data-views-filters .provider=${provider}></ds-data-views-filters
        ><ds-data-views-pagination
          .provider=${provider}
        ></ds-data-views-pagination>`,
    );

    const summary = readPaginationSummary(queryDeep(page));

    expect(summary.getRootNode()).toBe(
      page.querySelector("ds-data-views-pagination")?.shadowRoot,
    );
  });
});
