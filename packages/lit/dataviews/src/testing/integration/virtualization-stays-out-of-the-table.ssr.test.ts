import path from "node:path";
import { describe, expect, it } from "vitest";
import { listModules } from "../../../testing/index.js";

/** The package's own virtualization, by its folder. */
const OWN = path.resolve("src/lib/virtualization") + path.sep;

/** A module of the core's virtualization: any other folder of that name. */
const isCores = (id: string): boolean =>
  /[\\/]virtualization[\\/]/.test(id) && !id.startsWith(OWN);

const quote = (entry: string): string =>
  JSON.stringify(path.resolve("src/lib", entry));

describe("virtualization stays out of the table", () => {
  it("ships none of it with the table, and the whole of it with its own entry, over one core", async () => {
    const table = await listModules(
      `export { default } from ${quote("elements/DataViewsTable/index.ts")};`,
    );
    const virtualized = await listModules(
      `export { default } from ${quote("elements/DataViewsTable/index.ts")};
export { virtualizeRows } from ${quote("virtualization/index.ts")};`,
    );
    const listOwn = (modules: readonly string[]) =>
      modules
        .filter((id) => id.startsWith(OWN))
        .map((id) => path.basename(id))
        .sort();

    // The key alone: the table reads a descriptor, and loads none of what
    // one carries.
    expect(listOwn(table)).toEqual(["constants.ts"]);
    expect(table.filter(isCores)).toEqual([]);
    expect(listOwn(virtualized)).toEqual([
      "VirtualBodyController.ts",
      "constants.ts",
      "virtualizeRows.ts",
    ]);
    expect(virtualized.filter(isCores).length).toBeGreaterThan(0);
    // One copy of the core under both: a provider is known by its registry.
    const core = (modules: readonly string[]) =>
      modules.filter((id) => /machine[\\/]createMachine\./.test(id));
    expect(core(virtualized)).toHaveLength(core(table).length);
  }, 120_000);
});
