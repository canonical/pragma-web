import { describe, expect, it } from "vitest";
import showConsumerCode from "./showConsumerCode.js";

/** The code a story's panel shows for the given consumer. */
const readCode = (config: Parameters<typeof showConsumerCode>[0]): string =>
  showConsumerCode(config).docs.source.code;

describe("showConsumerCode", () => {
  it("shows tsx", () => {
    expect(
      showConsumerCode({
        parts: ["DataViewsTable"],
        render: "<DataViewsTable />",
      }).docs.source.language,
    ).toBe("tsx");
  });

  it("wires the machines over a local array by default", () => {
    const code = readCode({
      parts: ["DataViews", "DataViewsTable"],
      render:
        "<DataViews provider={provider}>\n\n  <DataViewsTable />\n</DataViews>",
    });
    expect(code).toBe(`import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import { DataViews, DataViewsTable } from "@canonical/dataviews-react";
import { useState } from "react";
import { machineCollection, machines } from "./machines.js";

export function Machines() {
  // Built once: the parts observe it, which starts its source and ports.
  const [provider] = useState(() =>
    createDataViewsProvider({
      collection: machineCollection,
      source: createArraySource({
        rows: machines,
        collection: machineCollection,
        searchFields: ["name", "owner"],
      }),
    }),
  );
  return (
    <DataViews provider={provider}>

      <DataViewsTable />
    </DataViews>
  );
}`);
  });

  it("imports each part the render places, beside the parts named", () => {
    const code = readCode({
      parts: ["DataViews", "createColumns"],
      render:
        "<DataViews provider={provider}>\n  <DataViewsSearch />\n  <DataViewsTable columns={columns} />\n</DataViews>",
    });
    expect(code).toContain(
      'import { DataViews, createColumns, DataViewsSearch, DataViewsTable } from "@canonical/dataviews-react";',
    );
  });

  it("imports the settings menu the render places, each name once", () => {
    const code = readCode({
      parts: ["DataViews", "DataViewsTable"],
      render:
        "<DataViews provider={provider}>\n  <DataViewsTable settings={<DataTableSettingsMenu />} />\n</DataViews>",
    });
    expect(code).toContain(
      'import { DataViews, DataViewsTable, DataTableSettingsMenu } from "@canonical/dataviews-react";',
    );
  });

  it("imports each part the declarations place", () => {
    const code = readCode({
      parts: ["DataViews"],
      declarations: "const Bar = () => <DataViewsSearch />;",
      render: "<DataViews provider={provider}>\n  <Bar />\n</DataViews>",
    });
    expect(code).toContain(
      'import { DataViews, DataViewsSearch } from "@canonical/dataviews-react";',
    );
  });

  it("takes no type argument for a part", () => {
    const code = readCode({
      parts: ["DataViews"],
      coreTypes: ["DataViewsMessages"],
      declarations: "const WORDS: Partial<DataViewsMessages> = {};",
      render: "<DataViews provider={provider} messages={WORDS} />",
    });
    expect(code).toContain(
      'import { DataViews } from "@canonical/dataviews-react";',
    );
  });

  it("names the core's functions and types the declarations use", () => {
    const code = readCode({
      parts: ["DataViewsTable"],
      core: ["createCollection"],
      coreTypes: ["Query"],
      render: "<DataViewsTable />",
    });
    expect(code).toContain(
      "  createDataViewsProvider,\n  createCollection,\n  type Query,\n}",
    );
  });

  it("imports no array source a custom source does not use", () => {
    const code = readCode({
      parts: ["DataViewsTable"],
      source: "createRestSource()",
      render: "<DataViewsTable />",
    });
    expect(code).not.toContain("createArraySource,");
    expect(code).toContain("source: createRestSource(),");
  });

  it("gives the provider the browser's store", () => {
    const code = readCode({
      parts: ["DataViewsTable"],
      store: true,
      render: "<DataViewsTable />",
    });
    expect(code).toContain(
      'import { createIndexedDBViewStore } from "@canonical/dataviews-core/indexeddb";',
    );
    expect(code).toContain('database: "operations-console-views",');
    expect(code).toContain(
      "      views: createSavedViews(store),\n      persistor: store,",
    );
  });

  it("carries the starting query, navigation and facets", () => {
    const code = readCode({
      parts: ["DataViewsTable"],
      query: "status=failed",
      navigation: "createWindowNavigation()",
      facets: ["status", "cores"],
      render: "<DataViewsTable />",
    });
    expect(code).toContain("      navigation: createWindowNavigation(),");
    expect(code).toContain('      initialState: { query: "status=failed" },');
    expect(code).toContain('      facets: ["status", "cores"],');
  });

  it("takes the request's URL where a server renders the component", () => {
    const code = readCode({
      parts: ["DataViewsTable"],
      request: "/machines?status=failed",
      render: "<DataViewsTable />",
    });
    expect(code).toContain("  createRequestNavigation,\n");
    expect(code).toContain(`// A server renders it for each request, as
// renderToString(<Machines url={request.url} />), here for
// /machines?status=failed
export function Machines({ url }: { readonly url: string }) {
  // Built over the request, whose query it reads; a server subscribes to nothing.
`);
    expect(code).toContain(
      "      navigation: createRequestNavigation({ url }),\n",
    );
  });

  it("issues the commands once the provider is built", () => {
    const code = readCode({
      parts: ["DataViewsTable"],
      prepare: "provider.refresh();",
      render: "<DataViewsTable />",
    });
    expect(code).toContain("const [provider] = useState(() => {");
    expect(code).toContain(
      "\n    provider.refresh();\n    return provider;\n  });",
    );
  });

  it("gives a source that runs actions the runner built over it", () => {
    const code = readCode({
      parts: ["DataViewsTable"],
      source: "createArraySource({\n  rows: machines,\n  runAction: run,\n})",
      render: "<DataViewsTable />",
    });
    expect(code).toContain("  createActionRunner,\n");
    expect(code).toContain(
      "  const [provider] = useState(() => {\n    const source = createArraySource({\n      rows: machines,\n      runAction: run,\n    });\n",
    );
    expect(code).toContain(
      "      source,\n      actions: createActionRunner,\n",
    );
    expect(code).toContain("    });\n    return provider;\n  });");
  });

  it("places further imports, declarations and hooks", () => {
    const code = readCode({
      parts: ["DataViewsTable"],
      imports: 'import { racks } from "./racks.js";',
      declarations: "const columns = [];",
      hooks: ["useMemo"],
      render: "<DataViewsTable />",
    });
    expect(code).toContain('import { useState, useMemo } from "react";');
    expect(code).toContain('import { racks } from "./racks.js";');
    expect(code).not.toContain("./machines.js");
    expect(code).toContain("\n\nconst columns = [];\n\nexport function");
  });
});
