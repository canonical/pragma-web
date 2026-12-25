import { describe, expect, it } from "vitest";
import showBarCode from "./showBarCode.js";

describe("showBarCode", () => {
  it("shows what stands above the bar, the bar at its width and its table", () => {
    const { consumerCode } = showBarCode({
      above: "<DataViewsActionBar />",
      bar: "<DataViewsQueryBar quickFilters={[]} />",
      inlineSize: "20rem",
      selectable: true,
    });
    expect(consumerCode).toContain(
      '  import { DataViews, DataViewsActionBar, DataViewsQueryBar, DataViewsTable } from "@canonical/dataviews-svelte";\n',
    );
    expect(consumerCode).toContain(`<DataViews {provider}>
  <DataViewsActionBar />
  <div style="inline-size: 20rem">
    <DataViewsQueryBar quickFilters={[]} />
  </div>
  <DataViewsTable {columns} label="Machines" selectable />
</DataViews>`);
  });

  it("shows the bar alone, over a server's request", () => {
    const { consumerCode } = showBarCode({
      request: "/machines?status=deployed",
      withTable: false,
    });
    expect(consumerCode).toContain("createRequestNavigation({ url })");
    expect(consumerCode).not.toMatch(/columns|Table|facets/);
  });
});
