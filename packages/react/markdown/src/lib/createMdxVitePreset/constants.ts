import { rehypePreset, remarkPreset } from "@canonical/markdown-core";
import type { Options } from "@mdx-js/rollup";

/**
 * The unified plugins MDX pages compile with: the presets `readMarkdown`
 * runs, so a page parses GitHub-flavoured Markdown and admonitions, and gets
 * the same heading ids, as the same text read as Markdown.
 */
export const MDX_PLUGINS: Required<
  Pick<Options, "remarkPlugins" | "rehypePlugins">
> = {
  remarkPlugins: [...remarkPreset],
  rehypePlugins: [...rehypePreset],
};
