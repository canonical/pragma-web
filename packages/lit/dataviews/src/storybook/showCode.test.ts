import { describe, expect, it } from "vitest";
import showCode from "./showCode.js";

describe("showCode", () => {
  it("spells a page an application could paste: its imports, its provider and what it draws", () => {
    const { code } = showCode({
      elements: ["DataViewsTable"],
      declarations: "const columns = createColumns({});",
      query: "page=1&size=5",
      prepare: "provider.store.query.setSearch('a');",
      render: "<ds-data-views-table></ds-data-views-table>",
    }).docs.source;

    expect(code).toContain('import "@canonical/dataviews-lit/DataViewsTable";');
    expect(code).toContain(
      'import { createColumns } from "@canonical/dataviews-lit";',
    );
    expect(code).toContain('initialState: { query: "page=1&size=5" },');
    expect(code.indexOf("const columns")).toBeLessThan(
      code.indexOf("const provider"),
    );
    expect(code.indexOf("setSearch")).toBeGreaterThan(
      code.indexOf("const provider"),
    );
    expect(code).toContain(
      "export const page = html`<ds-data-views-table></ds-data-views-table>`;",
    );
  });

  it("names what else the page takes from the core, and its own import lines", () => {
    const { code } = showCode({
      core: ["createSavedViews"],
      imports: ['import { platform } from "./router.js";'],
      elements: [],
      render: "",
    }).docs.source;

    expect(code).toContain(
      'import { createArraySource, createDataViewsProvider, createSavedViews } from "@canonical/dataviews-core";',
    );
    expect(code).toContain('import { platform } from "./router.js";');
  });
});
