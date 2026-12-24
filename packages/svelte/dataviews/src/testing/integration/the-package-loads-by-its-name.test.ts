import { describe, expect, it } from "vitest";
import { bundleConsumer } from "../../../testing/index.js";

/** The modules of one folder of the built package. */
const listUnder = (modules: readonly string[], folder: string) =>
  modules.filter((id) => id.startsWith(`dist/${folder}/`));

/** What only an application on SvelteKit can load. */
const isSvelteKit = (id: string): boolean =>
  /^(\$app|@sveltejs\/kit)(\/|$)/.test(id);

// The package is found by its name, through its `exports`: what loads is the
// package as it was built before the tests ran.
describe("the package loads by its name", () => {
  it("offers every approved value from its root", async () => {
    const root = await import("@canonical/dataviews-svelte");

    expect(Object.keys(root).sort()).toEqual([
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
      "createColumns",
      "getDataViews",
      "useDataViewsValue",
      "useReset",
    ]);
    expect(
      Object.values(root).every((value) => typeof value === "function"),
    ).toBe(true);
    // The whole built package is compiled as it loads.
  }, 30_000);

  it("loads from its root no row virtualization and nothing of SvelteKit", async () => {
    const { modules, outside } = await bundleConsumer(
      `export * from "@canonical/dataviews-svelte";`,
    );

    expect(modules).toContain(
      "dist/pattern/DataViewsTable/DataViewsTable.svelte",
    );
    // The key a descriptor is read by is the table's; the body behind it,
    // and the core's virtual rows, are not.
    expect(listUnder(modules, "virtualization")).toEqual([
      "dist/virtualization/constants.js",
      "dist/virtualization/readVirtualized.js",
    ]);
    expect(
      modules.filter((id) => id.endsWith("/createVirtualRows.js")),
    ).toEqual([]);
    expect(listUnder(modules, "kit")).toEqual([]);
    expect(outside.filter(isSvelteKit)).toEqual([]);
  }, 30_000);

  it("loads the body that mounts the rows from the virtualization entry alone", async () => {
    const { modules } = await bundleConsumer(
      `export * from "@canonical/dataviews-svelte/virtualization";`,
    );

    expect(modules).toContain(
      "dist/virtualization/common/VirtualBody/VirtualBody.svelte",
    );
    expect(
      modules.filter((id) => id.endsWith("/createVirtualRows.js")),
    ).toHaveLength(1);
    // Nothing of the table: the body draws rows through what the table
    // hands it.
    expect(listUnder(modules, "pattern")).toEqual([]);
  }, 30_000);

  it("leaves SvelteKit's own modules to the kit entry, and to the application", async () => {
    const { modules, outside } = await bundleConsumer(
      `export * from "@canonical/dataviews-svelte/kit";`,
    );

    expect(listUnder(modules, "kit")).toEqual([
      "dist/kit/useKitNavigation.svelte.js",
      "dist/kit/useLoadedSource.svelte.js",
    ]);
    expect(outside.filter(isSvelteKit).sort()).toEqual([
      "$app/env",
      "$app/navigation",
      "$app/state",
    ]);
    // The adapters draw nothing: no part comes with them.
    expect(listUnder(modules, "pattern")).toEqual([]);
  }, 30_000);
});
