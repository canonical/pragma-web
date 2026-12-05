import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The namespace of the design-system graph. */
export const DS_NAMESPACE = "https://ds.canonical.com/";

/** The tier whose modifier families the package exports. */
export const TIER = "global";

/**
 * The directories of the published `@canonical/design-system` data that hold
 * the tier's modifier families and modifiers, one Turtle file per entity.
 */
export const DATA_DIRECTORIES = ["modifier_family", "modifier"].map((type) =>
  join(
    dirname(
      createRequire(import.meta.url).resolve(
        "@canonical/design-system/package.json",
      ),
    ),
    "data",
    TIER,
    type,
  ),
);

/** The file the constants are written to. */
export const OUTPUT_FILE = fileURLToPath(
  new URL("../../src/modifierFamilies/constants.ts", import.meta.url),
);

/** The first line of the generated file. */
export const GENERATED_NOTICE =
  "// This file is generated: run `bun run generate:modifier-families` to change it.";

/** The width Biome formats the generated source to. */
export const LINE_WIDTH = 80;
