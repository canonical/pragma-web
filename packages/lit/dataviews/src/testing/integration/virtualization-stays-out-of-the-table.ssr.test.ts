import path from "node:path";
import { build } from "vite";
import { describe, expect, it } from "vitest";

/** One built file of a consumer's bundle, as far as its modules are read. */
type Built = {
  readonly output: readonly {
    readonly type: string;
    readonly moduleIds?: readonly string[];
  }[];
};

/** The package's own virtualization, by its folder. */
const OWN = path.resolve("src/lib/virtualization") + path.sep;

/** A module of the core's virtualization: any other folder of that name. */
const isCores = (id: string): boolean =>
  /[\\/]virtualization[\\/]/.test(id) && !id.startsWith(OWN);

/**
 * Bundle one consumer of the package's sources as an application would, the
 * core with it, and list the modules the bundle holds.
 *
 * @note Impure: runs a build, and writes nothing.
 */
const listModules = async (source: string): Promise<readonly string[]> => {
  const result = (await build({
    configFile: false,
    logLevel: "silent",
    // Resolved from the package root, where the suite runs.
    root: path.resolve("."),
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
      rollupOptions: {
        input: "consumer",
        // An application build drops its entry's exports, and with them
        // everything but side effects: keep them, as a consumer's use would.
        preserveEntrySignatures: "strict",
        external: [/^lit($|\/)/, /^@lit\//, /^@lit-labs\//],
      },
    },
  })) as Built | readonly Built[];
  return (Array.isArray(result) ? result : [result as Built])
    .flatMap(({ output }) => output)
    .flatMap((file) => (file.type === "chunk" ? (file.moduleIds ?? []) : []));
};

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
