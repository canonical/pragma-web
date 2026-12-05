import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ASSETS_DIRECTORY,
  formatComponentName,
  readIconNames,
  renderIconMarkup,
} from "../../../../../scripts/icons/index.js";
import type { IconComponentProps } from "../types.js";
import * as glyphs from "./index.js";

const ICON_NAMES = readIconNames();

const components = glyphs as Record<string, ComponentType<IconComponentProps>>;

describe("generated icon components", () => {
  it("cover every icon file ds-assets ships", () => {
    expect(Object.keys(components).sort()).toEqual(
      ICON_NAMES.map(formatComponentName).sort(),
    );
  });

  // The markup the Svelte icon components render too: the icon file's
  // content inside a symbol, with every internal id scoped to the symbol id.
  it.each(ICON_NAMES)("%s draws its glyph inline", (icon) => {
    const Glyph = components[formatComponentName(icon)];
    const html = renderToString(<Glyph />);
    const id = html.match(/<symbol id="([^"]+)"/)?.at(1) ?? "";
    const svg = readFileSync(join(ASSETS_DIRECTORY, `${icon}.svg`), "utf8");
    expect(id).toMatch(new RegExp(`-${icon}$`));
    expect(html).toBe(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="ds icon" aria-hidden="true"><symbol id="${id}" viewBox="0 0 16 16">${renderIconMarkup(icon, svg, id)}</symbol><use href="#${id}"></use></svg>`,
    );
  });
});
