import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ASSETS_DIRECTORY } from "./constants.js";
import formatComponentName from "./formatComponentName.js";
import readIconNames from "./readIconNames.js";
import renderBarrel from "./renderBarrel.js";
import renderIconComponent from "./renderIconComponent.js";

/**
 * Returns the source of every icon component and of their barrel, keyed by
 * file name in the glyphs directory.
 * @note Impure: reads the icon files.
 */
export default function renderIconFiles(
  directory = ASSETS_DIRECTORY,
): Map<string, string> {
  const iconNames = readIconNames(directory);
  const files = new Map<string, string>();
  for (const iconName of iconNames) {
    const svg = readFileSync(join(directory, `${iconName}.svg`), "utf8");
    files.set(
      `${formatComponentName(iconName)}.tsx`,
      renderIconComponent(iconName, svg),
    );
  }
  files.set("index.ts", renderBarrel(iconNames));
  return files;
}
