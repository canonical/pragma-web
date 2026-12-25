import { describe, expect, it } from "vitest";
import showBarCode from "./showBarCode.js";

/** The code a bar story's panel shows. */
const readCode = (config?: Parameters<typeof showBarCode>[0]): string =>
  showBarCode(config).docs.source.code;

describe("showBarCode", () => {
  it("shows the bar over the machines and their table", () => {
    expect(
      readCode({ query: "status=deployed" }),
    ).toBe(`import { createArraySource, createDataViewsProvider } from "@canonical/dataviews-core";
import { createColumns } from "@canonical/dataviews-lit";
import "@canonical/dataviews-lit/DataViews";
import "@canonical/dataviews-lit/DataViewsQueryBar";
import "@canonical/dataviews-lit/DataViewsTable";
import { html } from "lit";
import { machineCollection, machines } from "./machines.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "hostname", header: "Host" },
    { field: "status", header: "Status" },
    { field: "memory", header: "Memory (MiB)" },
    { field: "tags", header: "Tags" },
    { field: "owner", header: "Owner" },
    { field: "deployed", header: "Deployed" },
  ],
});

// Built once: the elements observe it, which starts its source.
const provider = createDataViewsProvider({
  collection: machineCollection,
  source: createArraySource({
    rows: machines,
    collection: machineCollection,
    searchFields: ["hostname"],
  }),
  facets: ["status", "tags"],
  initialState: { query: "status=deployed" },
});

export const page = html\`<ds-data-views .provider=\${provider}>
  <ds-data-views-query-bar></ds-data-views-query-bar>
  <ds-data-views-table
    label="Machines"
    .columns=\${columns}
  ></ds-data-views-table>
</ds-data-views>\`;`);
  });

  it("places what stands above the bar, the bar's own source and its width", () => {
    const code = readCode({
      above: "<ds-data-views-action-bar></ds-data-views-action-bar>",
      bar: "<ds-data-views-query-bar label=Machines></ds-data-views-query-bar>",
      inlineSize: "20rem",
      selectable: true,
    });
    expect(code).toContain(`
  <ds-data-views-action-bar></ds-data-views-action-bar>
  <div style="inline-size: 20rem">
    <ds-data-views-query-bar label=Machines></ds-data-views-query-bar>
  </div>
  <ds-data-views-table
    label="Machines"
    selectable
`);
    expect(code).toContain(
      'import "@canonical/dataviews-lit/DataViewsActionBar";',
    );
  });

  it("shows the bar alone, over a server's request", () => {
    const code = readCode({
      request: "/machines?status=deployed",
      withTable: false,
    });
    expect(code).toContain("export function drawMachines(url: string)");
    expect(code).not.toMatch(/columns|Table|facets/);
  });
});
