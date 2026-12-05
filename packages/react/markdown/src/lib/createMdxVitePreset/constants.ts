import { rehypePreset, remarkPreset } from "@canonical/markdown-core";
import type { Options } from "@mdx-js/rollup";

/**
 * The options MDX pages compile with: the presets `readMarkdown` runs, so a
 * page parses GitHub-flavoured Markdown and admonitions, and gets the same
 * heading ids, as the same text read as Markdown; and a table cell's
 * alignment kept as its `align` attribute, as `MarkdownTree` draws it,
 * rather than turned into a style.
 */
export const MDX_PLUGINS: Required<
  Pick<Options, "remarkPlugins" | "rehypePlugins" | "tableCellAlignToStyle">
> = {
  remarkPlugins: [...remarkPreset],
  rehypePlugins: [...rehypePreset],
  tableCellAlignToStyle: false,
};
