import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DATA_DIRECTORIES } from "./constants.js";
import parseModifierFamilies from "./parseModifierFamilies.js";
import type { ModifierFamilyEntry } from "./types.js";

/**
 * Returns the tier's modifier families from the published design-system data.
 * @note Impure: reads the Turtle files.
 */
export default function readModifierFamilies(
  directories: readonly string[] = DATA_DIRECTORIES,
): ModifierFamilyEntry[] {
  return parseModifierFamilies(
    directories.flatMap((directory) =>
      readdirSync(directory)
        .filter((file) => file.endsWith(".ttl"))
        .sort()
        .map((file) => readFileSync(join(directory, file), "utf8")),
    ),
  );
}
