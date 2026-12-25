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
      core: ["createSavedViews", "type ViewStore"],
      imports: ['import { platform } from "./router.js";'],
      elements: [],
      render: "",
    }).docs.source;

    expect(code).toContain(
      'import { createArraySource, createDataViewsProvider, createSavedViews, type ViewStore } from "@canonical/dataviews-core";',
    );
    expect(code).toContain('import { platform } from "./router.js";');
  });

  it("takes from the records' module what the page reads, and nothing it declares itself", () => {
    const { code } = showCode({
      elements: [],
      declarations: `// The machines of one Machine type.
const machineCollection = createCollection({
  identify: (machine: Machine) => machine.id,
});`,
      provider: "source: machinesApi,",
      render: "",
    }).docs.source;

    expect(code).toContain(
      'import { type Machine, machinesApi } from "./machines.js";',
    );
    expect(code).not.toContain("createArraySource");
  });

  it("gives the provider its navigation and its facets", () => {
    const { code } = showCode({
      elements: [],
      navigation: "createWindowNavigation({ platform })",
      facets: ["status", "cores"],
      render: "",
    }).docs.source;

    expect(code).toContain(`
  navigation: createWindowNavigation({ platform }),
  facets: ["status", "cores"],
});`);
  });

  it("builds the provider for each request, where a server draws the page", () => {
    const { code } = showCode({
      names: [],
      elements: ["DataViews"],
      request: "/machines?status=failed",
      render: "<ds-data-views></ds-data-views>",
    }).docs.source;

    expect(code).toContain(
      'import { connectDataViews } from "@canonical/dataviews-lit/server";',
    );
    expect(code).toContain(`connectDataViews();

// The page's markup for one request, by its URL, here for
// /machines?status=failed
export function drawMachines(url: string): string {
  const provider = createDataViewsProvider({`);
    expect(code).toContain("    navigation: createRequestNavigation({ url }),");
    expect(code).not.toContain("export const page");
  });
});
