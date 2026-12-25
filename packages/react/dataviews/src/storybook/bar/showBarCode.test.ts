import { describe, expect, it } from "vitest";
import showBarCode from "./showBarCode.js";

/** The code a bar story's panel shows. */
const readCode = (config?: Parameters<typeof showBarCode>[0]): string =>
  showBarCode(config).docs.source.code;

describe("showBarCode", () => {
  it("shows the bar over the machines and their table", () => {
    expect(readCode({ query: "status=deployed" })).toBe(`import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import { DataViews, createColumns, DataViewsQueryBar, DataViewsTable } from "@canonical/dataviews-react";
import { useState } from "react";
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

export function Machines() {
  // Built once: the parts observe it, which starts its source and ports.
  const [provider] = useState(() =>
    createDataViewsProvider({
      collection: machineCollection,
      source: createArraySource({
        rows: machines,
        collection: machineCollection,
        searchFields: ["hostname"],
      }),
      initialState: { query: "status=deployed" },
      facets: ["status", "tags"],
    }),
  );
  return (
    <DataViews provider={provider}>
      <DataViewsQueryBar />
      <DataViewsTable columns={columns} label="Machines" />
    </DataViews>
  );
}`);
  });

  it("places what stands above the bar, the bar's props and its width", () => {
    const code = readCode({
      above: "<DataViewsActionBar />",
      bar: '<DataViewsQueryBar quickFilters={["status"]} />',
      inlineSize: "20rem",
      selectable: true,
      declarations: "// One note.",
    });
    expect(code).toContain("});\n\n// One note.\n\nexport function");
    expect(code).toContain(`    <DataViews provider={provider}>
      <DataViewsActionBar />
      <div style={{ inlineSize: "20rem" }}>
        <DataViewsQueryBar quickFilters={["status"]} />
      </div>
      <DataViewsTable columns={columns} label="Machines" selectable />
    </DataViews>`);
  });

  it("shows the bar alone, over a server's request", () => {
    const code = readCode({
      request: "/machines?status=deployed",
      withTable: false,
    });
    expect(code).toContain("export function Machines({ url }");
    expect(code).not.toMatch(/columns|Table|facets/);
  });
});
