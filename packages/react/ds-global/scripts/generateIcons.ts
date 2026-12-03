/**
 * Writes one React component per `@canonical/ds-assets` icon into
 * `src/lib/component/Icon/glyphs/`, plus the barrel that exports them, and
 * removes the components of icons that no longer exist.
 *
 * Each component renders the shared `Icon` with the icon's own SVG content, so
 * the glyph ships inside the JavaScript and draws on first paint, server
 * rendering included. Run it whenever the icons in `@canonical/ds-assets`
 * change: `bun run generate:icons`. The glyphs test fails while the checked-in
 * components differ from what it writes.
 */
import { readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { GLYPHS_DIRECTORY, renderIconFiles } from "./icons/index.js";

const files = renderIconFiles();
for (const stale of readdirSync(GLYPHS_DIRECTORY)) {
  if (!files.has(stale) && !/\.tests?\./.test(stale)) {
    rmSync(join(GLYPHS_DIRECTORY, stale));
  }
}
for (const [file, source] of files) {
  writeFileSync(join(GLYPHS_DIRECTORY, file), source);
}
console.log(`Wrote ${files.size - 1} icon components to ${GLYPHS_DIRECTORY}`);
