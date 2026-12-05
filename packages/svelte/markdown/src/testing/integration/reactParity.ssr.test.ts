import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { Markdown } from "../../lib/index.js";
import { goldenCases } from "../fixtures.goldenCases.js";
import { reactGolden } from "../fixtures.reactGolden.js";
import normalizeMarkup from "../normalizeMarkup.js";

/**
 * The React markup, with the places the drawers differ rewritten to the
 * Svelte drawing:
 *
 * - inline code: React draws the design system's `InlineCode`
 *   (`class="ds inline-code code"`), which the Svelte design system lacks, so
 *   Svelte draws a plain `<code>`;
 * - a table cell's alignment: React draws it as a `text-align` style, Svelte
 *   as the `align` attribute, so no value from a tree reaches a style;
 * - announcements: the Svelte design system's `Announcement` writes a space
 *   between its icon, heading and content;
 * - images: React 19 adds a `<link rel="preload">` for each image it renders,
 *   which is React's, not the document's.
 */
function toSvelteDrawing(react: string): string {
  return react
    .replace(
      /<code class="ds inline-code code( ([^"]*))?"/g,
      (_match, _rest, own) => (own ? `<code class="${own}"` : "<code"),
    )
    .replace(/ style="text-align:(\w+)"/g, ' align="$1"')
    .replace(
      /<\/span><span class="(text|content)">/g,
      '</span> <span class="$1">',
    )
    .replace(/<link rel="preload"[^>]*\/>/g, "");
}

describe("parity with the React drawer", () => {
  it.each(Object.keys(goldenCases))("draws %s as React does", (name) => {
    const svelte = render(Markdown, {
      props: goldenCases[name] as { source: string; sanitize: boolean },
    }).body;

    expect(normalizeMarkup(svelte)).toBe(
      normalizeMarkup(toSvelteDrawing(reactGolden[name] as string)),
    );
  });
});
