import { readdirSync } from "node:fs";
import { ASSETS_DIRECTORY } from "./constants.js";

/**
 * Returns the names of the icons in a directory of SVG files, sorted.
 * @note Impure: reads the directory.
 */
export default function readIconNames(directory = ASSETS_DIRECTORY): string[] {
  return readdirSync(directory)
    .filter((file) => file.endsWith(".svg"))
    .map((file) => file.slice(0, -".svg".length))
    .sort();
}
