import * as files from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findEntrySource, listReachableFiles } from "../../../testing/index.js";

/**
 * Where the prototypes stand, from the package root: the four parts, and the
 * status item only they draw.
 */
const PROTOTYPES = [
  "src/lib/common/RendererSwitch",
  "src/lib/common/StatusItem",
  "src/lib/pattern/DataViewsCards",
  "src/lib/pattern/DataViewsChart",
  "src/lib/pattern/DataViewsChartWithTable",
] as const;

/** The prototypes' files among those a walk reached, from the package root. */
const listPrototypes = (reached: readonly string[]): readonly string[] =>
  reached
    .map((file) => path.relative(path.resolve("."), file))
    .filter((file) =>
      PROTOTYPES.some((folder) => file.startsWith(`${folder}${path.sep}`)),
    );

/** The source barrel of every entry `package.json` offers. */
function listEntryBarrels(): readonly string[] {
  // Resolved from the package root, where the suite runs.
  const manifest: {
    readonly exports: Readonly<Record<string, { readonly types: string }>>;
  } = JSON.parse(files.readFileSync(path.resolve("package.json"), "utf8"));
  return Object.values(manifest.exports).map(({ types }) =>
    path.resolve(findEntrySource(types)),
  );
}

describe("no entry reaches a prototype", () => {
  it("finds every prototype where it stands", () => {
    for (const folder of PROTOTYPES) {
      expect(files.existsSync(path.resolve(folder))).toBe(true);
    }
  });

  it("reaches no file of a prototype from any entry of the package", () => {
    const barrels = listEntryBarrels();
    expect(barrels).toHaveLength(3);

    const reached = barrels.flatMap(listReachableFiles);

    // The walk follows Svelte files and their private parts.
    expect(reached).toContain(
      path.resolve("src/lib/pattern/DataViewsTable/common/Row/Row.svelte"),
    );
    expect(listPrototypes(reached)).toEqual([]);
  });

  it("reaches every prototype from the stories that draw it", () => {
    const reached = listPrototypes(
      [
        "src/lib/pattern/DataViewsCards/DataViewsCards.stories.svelte",
        "src/lib/pattern/DataViewsChartWithTable/DataViewsChartWithTable.stories.svelte",
      ].flatMap(listReachableFiles),
    );

    for (const folder of PROTOTYPES) {
      expect(reached.some((file) => file.startsWith(folder))).toBe(true);
    }
  });
});
