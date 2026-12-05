/**
 * Writes `MODIFIER_FAMILIES` into `src/modifierFamilies/constants.ts` from the
 * modifier families of the global tier in the published
 * `@canonical/design-system` data: every family, its modifiers in `ds:sort`
 * order, each named by its IRI segment.
 *
 * Run it whenever the pinned `@canonical/design-system` changes:
 * `bun run generate:modifier-families`. With `--check`, it writes nothing and
 * fails while the checked-in file differs from what it would write.
 */
import { readFileSync, writeFileSync } from "node:fs";
import {
  OUTPUT_FILE,
  readModifierFamilies,
  renderConstants,
} from "./modifierFamilies/index.js";

const source = renderConstants(readModifierFamilies());

if (process.argv.includes("--check")) {
  if (readFileSync(OUTPUT_FILE, "utf8") !== source) {
    console.error(
      `${OUTPUT_FILE} differs from the design-system data: run \`bun run generate:modifier-families\`.`,
    );
    process.exit(1);
  }
} else {
  writeFileSync(OUTPUT_FILE, source);
  console.log(`Wrote ${OUTPUT_FILE}`);
}
