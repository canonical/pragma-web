import { GENERATED_NOTICE, LINE_WIDTH } from "./constants.js";
import type { ModifierFamilyEntry } from "./types.js";

/**
 * Renders the `MODIFIER_FAMILIES` constant for a list of families, formatted
 * as Biome formats it: a family's values stay on one line while it fits the
 * line width, and take one line each otherwise.
 */
export default function renderConstants(
  families: readonly ModifierFamilyEntry[],
): string {
  const entries = families.map(({ name, iri, values }) => {
    const quoted = values.map((value) => `"${value}"`);
    const inline = `  ${name}: [${quoted.join(", ")}],`;
    const property =
      inline.length <= LINE_WIDTH
        ? inline
        : `  ${name}: [\n${quoted.map((value) => `    ${value},`).join("\n")}\n  ],`;
    return `  /** @implements ${iri} */\n${property}`;
  });
  return [
    GENERATED_NOTICE,
    "export const MODIFIER_FAMILIES = {",
    ...entries,
    "} as const;",
    "",
  ].join("\n");
}
