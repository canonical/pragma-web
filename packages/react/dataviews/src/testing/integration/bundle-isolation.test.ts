// @vitest-environment node
/**
 * Bundle isolation, read from the output module graph of consumer bundles:
 * one rendering DataTable without virtualization ships no part of the
 * virtualization and none of the composition, one importing the
 * virtualization ships the implementation over a single copy of the core
 * both share, and the virtualized body loads no part of the table it is
 * rendered into. A bare provider ships neither the saved views nor the
 * action runner, and one given them ships both. React and the design
 * system's own packages stay external;
 * the DataViews core is bundled, so its modules are in the graph to be
 * counted.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { describe, expect, it } from "vitest";
import type { BundleOutput as Output } from "../../../testing/index.js";

/** The library folder, two levels up from `src/testing/integration`. */
const lib = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../lib",
);

/**
 * Bundle one consumer module; return its module graph, the part of it the
 * page loads first (the entry and its static imports), each chunk it loads
 * later, its code, its CSS and the CSS it loads first.
 */
const bundle = async (
  source: string,
): Promise<{
  readonly modules: string[];
  readonly initial: string[];
  readonly deferred: string[][];
  readonly initialCss: string;
  readonly code: string;
  readonly css: string;
}> => {
  const result = (await build({
    configFile: false,
    logLevel: "silent",
    root: path.dirname(path.dirname(lib)),
    plugins: [
      {
        name: "consumer",
        resolveId: (id) => (id === "consumer" ? "\0consumer" : null),
        load: (id) => (id === "\0consumer" ? source : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      rolldownOptions: {
        input: "consumer",
        // An application build drops its entry's exports, and with them
        // everything but side effects: keep them, as a consumer's use would.
        preserveEntrySignatures: "strict",
        external: (id) =>
          /^(react|react-dom)(\/|$)/.test(id) ||
          /^@canonical\/(?!dataviews-core)/.test(id),
      },
    },
  })) as Output | Output[];
  const files = (Array.isArray(result) ? result : [result]).flatMap(
    (output) => output.output,
  );
  const chunks = files.flatMap((file) => (file.type === "chunk" ? [file] : []));
  const loadedFirst = new Set<string>();
  const visit = (fileName: string): void => {
    if (loadedFirst.has(fileName)) return;
    loadedFirst.add(fileName);
    const chunk = chunks.find((each) => each.fileName === fileName);
    for (const imported of chunk?.imports ?? []) visit(imported);
  };
  for (const chunk of chunks) if (chunk.isEntry) visit(chunk.fileName);
  return {
    modules: chunks.flatMap((chunk) => chunk.moduleIds),
    initial: chunks.flatMap((chunk) =>
      loadedFirst.has(chunk.fileName) ? chunk.moduleIds : [],
    ),
    deferred: chunks.flatMap((chunk) =>
      loadedFirst.has(chunk.fileName) ? [] : [[...chunk.moduleIds]],
    ),
    code: files
      .flatMap((file) => (file.type === "chunk" ? [file.code] : []))
      .join(""),
    css: files
      .flatMap((file) =>
        file.type === "asset" && file.fileName.endsWith(".css")
          ? [String(file.source)]
          : [],
      )
      .join(""),
    initialCss: files
      .flatMap((file) =>
        file.type === "asset" &&
        chunks.some(
          (chunk) =>
            loadedFirst.has(chunk.fileName) &&
            chunk.viteMetadata?.importedCss.has(file.fileName) === true,
        )
          ? [String(file.source)]
          : [],
      )
      .join(""),
  };
};

const quotePath = (module: string): string =>
  JSON.stringify(path.join(lib, module));

/** A message only the saved views' commands carry. */
const SAVED_VIEWS =
  "the saved views are not listed, so the name cannot be checked";

/** A message only the action runner carries. */
const ACTION_RUNNER = "this source runs no actions";

/** A consumer mounting a table over an array source, given the provider's other ports. */
const tableOver = (ports: string, imports = ""): string =>
  `import { createArraySource, createCollection, createDataViewsProvider${imports} } from "@canonical/dataviews-core";
export { DataTable } from ${quotePath("index.ts")};
const collection = createCollection({ identify: (row) => row.id, fields: [{ field: "name", kind: "text" }] });
const source = createArraySource({ rows: [{ id: "m1", name: "alder" }], collection });
export const provider = createDataViewsProvider({ collection, source${ports} });`;

describe("bundle isolation", () => {
  it("stands the table alone: no virtualization, no composition", async () => {
    const { modules, css } = await bundle(
      `export { DataTable } from ${quotePath("index.ts")};`,
    );
    // The table's own graph is there, down to the core modules it runs on.
    expect(modules.some((id) => id.endsWith("DataTable.tsx"))).toBe(true);
    expect(modules.some((id) => id.endsWith("/rows/createRowScopes.js"))).toBe(
      true,
    );
    // The key a descriptor is read by is the table's; the implementation
    // behind it, and the core's range, are not.
    expect(
      modules.filter(
        (id) =>
          id.includes("/virtualization/") &&
          !id.endsWith("/lib/virtualization/constants.ts"),
      ),
    ).toEqual([]);
    // The standalone table is an adoption boundary of its own: a consumer
    // who never mounts a DataViews root ships no root, no connected part
    // and no context, only the table, the shared hooks and the core.
    expect(
      modules.filter(
        (id) =>
          id.includes("/DataViews/") &&
          !id.includes("/DataViews/common/renderers/DataTable/"),
      ),
    ).toEqual([]);
    expect(modules.filter((id) => id.endsWith("/DataViewsTable.tsx"))).toEqual(
      [],
    );
    expect(modules.filter((id) => id.includes("/PaginationBar/"))).toEqual([]);
    expect(css).toContain("data-table");
    expect(css).not.toContain("virtual");
  });

  it("loads every deferred part late in a whole screen, over one core", async () => {
    const { modules, initial, deferred } = await bundle(
      `export { DataTableSettingsMenu, DataViewsQueryBar, DataViewsTable } from ${quotePath("index.ts")};`,
    );
    expect(
      initial.filter((id) =>
        /\/(SuggestionsEngine|useSuggestions|AddFilterWalk|ResizeHandle|HeaderMenu)\.tsx?$|\/downshift\//.test(
          id,
        ),
      ),
    ).toEqual([]);
    expect(deferred.length).toBeGreaterThanOrEqual(4);
    // The placed settings menu ships first, with the table.
    expect(
      initial.some((id) => id.endsWith("/DataTableSettingsMenu.tsx")),
    ).toBe(true);
    // Each core module is in one chunk only.
    const core = modules.filter((id) => id.includes("/runtime/dataviews/"));
    expect(core.length).toBeGreaterThan(0);
    expect(new Set(core).size).toBe(core.length);
  });

  it("ships the root without any part", async () => {
    const { modules } = await bundle(
      `export { DataViews } from ${quotePath("index.ts")};`,
    );
    expect(modules.some((id) => id.includes("/pattern/DataViews/"))).toBe(true);
    // A part ships when the application imports it, never with the root.
    expect(
      modules.filter((id) =>
        /\/DataViews\/common\/(controls|renderers)\/|\/downshift\//.test(id),
      ),
    ).toEqual([]);
  });

  it("ships only the parts a composition imports", async () => {
    const { modules } = await bundle(
      `import * as entry from ${quotePath("index.ts")};
export const parts = [entry.DataViews, entry.DataViewsSearch, entry.DataViewsFilters, entry.DataViewsTable, entry.DataViewsPagination];`,
    );
    expect(modules.some((id) => id.endsWith("Filters.tsx"))).toBe(true);
    expect(
      modules.filter((id) =>
        /\/controls\/(DataViews)?(ActionBar|QueryBar|SavedViews|SortPanel)\/|\/(QueryInput|QueryChips?)\/|\/downshift\//.test(
          id,
        ),
      ),
    ).toEqual([]);
  });

  it("ships a bare provider without saved views or actions", async () => {
    const { code } = await bundle(tableOver(""));
    expect(code).toContain("createDataViewsProvider");
    expect(code).not.toContain(SAVED_VIEWS);
    expect(code).not.toContain(ACTION_RUNNER);
  });

  it("ships saved views and actions to a provider given them", async () => {
    const { code } = await bundle(
      tableOver(
        `, views: createSavedViews({ list: async () => ({ views: [], unreadable: [] }) }), actions: createActionRunner`,
        ", createActionRunner, createSavedViews",
      ),
    );
    expect(code).toContain(SAVED_VIEWS);
    expect(code).toContain(ACTION_RUNNER);
  });

  it("ships no mock endpoint, query client or story code from the root", async () => {
    const { modules } = await bundle(`export * from ${quotePath("index.ts")};`);
    // The whole application surface, the connected filters among it.
    expect(modules.some((id) => id.endsWith("TextFilter.tsx"))).toBe(true);
    // The server-backed stories reach their endpoints through these; an
    // application brings its own client, and nothing here ships one.
    expect(
      modules.filter((id) =>
        /\/node_modules\/(\.bun\/[^/]+\/node_modules\/)?(msw|@tanstack|relay-runtime|graphql)\/|\/src\/storybook\/|\/testing\//.test(
          id,
        ),
      ),
    ).toEqual([]);
  });

  it("loads the body without the table it is rendered into", async () => {
    // The entry point is named for its bytes: what it adds to a table is
    // the body, and a table's own graph is the table's to load.
    const { modules } = await bundle(
      `export { virtualizeRows } from ${quotePath("virtualization/index.ts")};`,
    );
    expect(modules.some((id) => id.endsWith("VirtualBody.tsx"))).toBe(true);
    // Nothing of the table's own folder: the body renders rows through the
    // renderer the table hands it, so it knows no row of its own.
    expect(modules.filter((id) => id.includes("/DataTable/"))).toEqual([]);
  });

  it("ships the implementation over one copy of the shared core", async () => {
    const { modules, css } = await bundle(
      `export { DataTable } from ${quotePath("index.ts")};
export { virtualizeRows } from ${quotePath("virtualization/index.ts")};`,
    );
    expect(modules.some((id) => id.endsWith("VirtualBody.tsx"))).toBe(true);
    expect(
      modules.filter((id) => id.endsWith("/createVirtualRange.js")),
    ).toHaveLength(1);
    expect(
      modules.filter((id) => id.endsWith("/observable/createChannel.js")),
    ).toHaveLength(1);
    // The core arrives one way only: as its built package.
    expect(
      modules.filter((id) => id.includes("/runtime/dataviews/src/")),
    ).toEqual([]);
    // A virtualized table's root rules ship with the table's own sheet.
    expect(css).toContain(".ds.data-table > .table.bounded");
  });

  it("loads the query suggestions after hydration", async () => {
    const { initial, deferred } = await bundle(
      `export { QueryInput } from ${quotePath("index.ts")};`,
    );
    expect(initial.some((id) => id.endsWith("/QueryInput.tsx"))).toBe(true);
    expect(
      initial.filter((id) =>
        /\/downshift\/|\/useSuggestions\.ts$|\/Suggestions\.tsx$/.test(id),
      ),
    ).toEqual([]);
    expect(
      deferred.some(
        (chunk) =>
          chunk.some((id) => id.endsWith("/useSuggestions.ts")) &&
          chunk.some((id) => id.includes("/downshift/")),
      ),
    ).toBe(true);
  });

  it("loads the sheet's filter walk after hydration", async () => {
    const { initial, deferred } = await bundle(
      `export { DataViewsQueryBar } from ${quotePath("index.ts")};`,
    );
    expect(initial.some((id) => id.endsWith("/Sheet.tsx"))).toBe(true);
    expect(
      initial.filter((id) => /\/(AddFilterWalk|StepListbox)\.tsx$/.test(id)),
    ).toEqual([]);
    expect(
      deferred.some((chunk) =>
        chunk.some((id) => id.endsWith("/AddFilterWalk.tsx")),
      ),
    ).toBe(true);
  });

  it("loads the column resize handle after hydration", async () => {
    const { initial, deferred } = await bundle(
      `export { DataTable } from ${quotePath("index.ts")};`,
    );
    expect(initial.some((id) => id.endsWith("/HeaderCell.tsx"))).toBe(true);
    expect(initial.filter((id) => id.endsWith("/ResizeHandle.tsx"))).toEqual(
      [],
    );
    expect(
      deferred.some((chunk) =>
        chunk.some((id) => id.endsWith("/ResizeHandle.tsx")),
      ),
    ).toBe(true);
  });

  it("loads the column menu after hydration", async () => {
    const { initial, deferred } = await bundle(
      `export { DataTable } from ${quotePath("index.ts")};`,
    );
    expect(initial.filter((id) => id.endsWith("/HeaderMenu.tsx"))).toEqual([]);
    expect(
      deferred.some((chunk) =>
        chunk.some((id) => id.endsWith("/HeaderMenu.tsx")),
      ),
    ).toBe(true);
  });

  it.fails("keeps the settings menu out of a bare table", async () => {
    const { initial } = await bundle(
      `export { DataTable } from ${quotePath("index.ts")};`,
    );
    expect(
      initial.filter((id) =>
        /\/(DataTableSettingsMenu|withDropdownMenu)\.tsx$/.test(id),
      ),
    ).toEqual([]);
  });

  it("sizes a bare table's menu slot from its first stylesheet", async () => {
    const { initialCss } = await bundle(
      `export { DataTable } from ${quotePath("index.ts")};`,
    );
    expect(initialCss).toContain(".ds.icon-button");
  });

  it("ships the settings menu with the table that places it", async () => {
    const { initial } = await bundle(
      `export { DataTable, DataTableSettingsMenu } from ${quotePath("index.ts")};`,
    );
    expect(
      initial.some((id) => id.endsWith("/DataTableSettingsMenu.tsx")),
    ).toBe(true);
  });
});
