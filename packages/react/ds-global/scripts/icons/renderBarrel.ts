import { GENERATED_NOTICE } from "./constants.js";
import formatComponentName from "./formatComponentName.js";

/** Renders the barrel that exports every icon component, in Biome's order. */
export default function renderBarrel(iconNames: readonly string[]): string {
  const exports = iconNames
    .map(formatComponentName)
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
    .map(
      (component) =>
        `export { default as ${component} } from "./${component}.js";`,
    );
  return `${GENERATED_NOTICE}\n${exports.join("\n")}\n`;
}
