import * as files from "node:fs";
import path from "node:path";
import { listUnmarkedNames } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import { listReachableFiles } from "../../../testing/index.js";

/** The folders of the four prototypes, from the package root. */
const FOLDERS = [
  "src/lib/elements/DataViewsCards",
  "src/lib/elements/DataViewsChart",
  "src/lib/elements/DataViewsChartWithTable",
  "src/lib/elements/RendererSwitch",
] as const;

/** Where the prototypes stand: their folders, and the status item only they draw. */
const PROTOTYPES = [
  ...FOLDERS.map((folder) => `${folder}${path.sep}`),
  "src/lib/common/templates/renderStatusItem.",
];

/** The prototypes' files among those a walk reached, from the package root. */
const listPrototypes = (reached: readonly string[]): readonly string[] =>
  reached
    .map((file) => path.relative(path.resolve("."), file))
    .filter((file) => PROTOTYPES.some((place) => file.startsWith(place)));

/** The source barrel of every entry `package.json` offers. */
function listEntryBarrels(): readonly string[] {
  // Resolved from the package root, where the suite runs.
  const manifest: {
    readonly exports: Readonly<Record<string, { readonly types: string }>>;
  } = JSON.parse(files.readFileSync(path.resolve("package.json"), "utf8"));
  return Object.values(manifest.exports).map(({ types }) =>
    path.resolve(
      types.replace("./dist/types/", "./src/").replace(/\.d\.ts$/, ".ts"),
    ),
  );
}

describe("no entry reaches a prototype", () => {
  it("finds every prototype where it stands", () => {
    for (const folder of FOLDERS) {
      expect(files.existsSync(path.resolve(folder, "index.ts"))).toBe(true);
    }
    expect(
      files.existsSync(
        path.resolve("src/lib/common/templates/renderStatusItem.ts"),
      ),
    ).toBe(true);
  });

  it("reaches no file of a prototype from any entry of the package", () => {
    const barrels = listEntryBarrels();
    expect(barrels).toHaveLength(13);

    const reached = barrels.flatMap(listReachableFiles);

    // The walk follows an element into its private parts, and its sheets.
    expect(reached).toContain(
      path.resolve("src/lib/elements/DataViewsTable/common/renderRow.ts"),
    );
    expect(reached).toContain(
      path.resolve("src/lib/elements/DataViewsTable/styles.css"),
    );
    expect(listPrototypes(reached)).toEqual([]);
  });

  it("reaches every prototype from the stories that draw it", () => {
    const reached = listPrototypes(
      [
        "src/lib/elements/DataViewsCards/DataViewsCards.stories.ts",
        "src/lib/elements/DataViewsChartWithTable/DataViewsChartWithTable.stories.ts",
      ].flatMap(listReachableFiles),
    );

    for (const place of PROTOTYPES) {
      expect(reached.some((file) => file.startsWith(place))).toBe(true);
    }
  });

  it("tags as experimental every name a prototype's module passes on: its class and its types", () => {
    for (const folder of FOLDERS) {
      // The module names its class `default`, which is judged where it is
      // declared, as the types are.
      for (const file of [`${path.basename(folder)}.ts`, "types.ts"]) {
        expect(
          listUnmarkedNames(
            path.resolve(folder, file),
            path.resolve("src/lib"),
          ),
        ).toEqual([]);
      }
    }
  });
});
