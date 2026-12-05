import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The directory that holds the `@canonical/ds-assets` SVG files. */
export const ASSETS_DIRECTORY = join(
  dirname(
    createRequire(import.meta.url).resolve("@canonical/ds-assets/package.json"),
  ),
  "icons",
);

/** The directory the icon components are written to. */
export const GLYPHS_DIRECTORY = fileURLToPath(
  new URL("../../src/lib/component/Icon/glyphs/", import.meta.url),
);

/** The first line of every generated file. */
export const GENERATED_NOTICE =
  "// This file is generated: run `bun run generate:icons` to change it.";

/** The placeholder the scoped content uses for the symbol id. */
export const ID_PLACEHOLDER = "{id}";

/** The width Biome formats the generated sources to. */
export const LINE_WIDTH = 80;
