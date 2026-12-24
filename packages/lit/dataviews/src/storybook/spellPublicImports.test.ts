import * as files from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import spellPublicImports from "./spellPublicImports.js";

/** The files the documentation's pages show, from the package root. */
const SHOWN = [
  "../../runtime/dataviews/testing/examples/locales/fr.ts",
  ...files
    .globSync("src/docs/guides/**/common/*.ts")
    .filter((file) => !file.endsWith(".test.ts")),
];

describe("spellPublicImports", () => {
  it("spells the packages by their public names, and the example records as a file beside this one", () => {
    expect(
      spellPublicImports(
        [
          'import { observe } from "../../../../index.js";',
          'import type { DataViewsMessages } from "../../../src/lib/index.js";',
          'import { machineCollection } from "@canonical/dataviews-core/testing";',
          'import type { Props } from "./types.js";',
          'import { html } from "lit";',
        ].join("\n"),
      ),
    ).toBe(
      [
        'import { observe } from "@canonical/dataviews-lit";',
        'import type { DataViewsMessages } from "@canonical/dataviews-core";',
        'import { machineCollection } from "./machines.js";',
        'import type { Props } from "./types.js";',
        'import { html } from "lit";',
      ].join("\n"),
    );
  });

  it("drops the tutorial note and the blank line before it", () => {
    expect(
      spellPublicImports(
        "/**\n * A toolbar.\n *\n * @experimental Pre-release: a tutorial example, not exported from the\n * package.\n */\n",
      ),
    ).toBe("/**\n * A toolbar.\n */\n");
  });

  it("leaves nothing of the repository in any file a page shows", () => {
    expect(SHOWN.length).toBeGreaterThan(1);
    for (const file of SHOWN) {
      const shown = spellPublicImports(
        files.readFileSync(path.resolve(file), "utf8"),
      );
      expect(shown).not.toMatch(/\.\.\/|@experimental|\/testing"/);
    }
  });
});
