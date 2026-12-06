import { HEADING_ID_PREFIX } from "@canonical/markdown-core";
import type { Options } from "@mdx-js/rollup";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkAdmonitions from "./remarkAdmonitions.js";

/**
 * The options MDX pages compile with, so a page reads like the same text
 * read by `readMarkdown`: GitHub-flavoured Markdown (`remark-gfm`) and
 * admonitions on the Markdown side; heading ids with the same
 * `user-content-` prefix and GitHub's slugs (`rehype-slug`) on the HTML
 * side; and a table cell's alignment kept as its `align` attribute, as
 * `MarkdownTree` draws it, rather than turned into a style.
 */
export const MDX_PLUGINS: Required<
  Pick<Options, "remarkPlugins" | "rehypePlugins" | "tableCellAlignToStyle">
> = {
  remarkPlugins: [remarkGfm, remarkAdmonitions],
  rehypePlugins: [[rehypeSlug, { prefix: HEADING_ID_PREFIX }]],
  tableCellAlignToStyle: false,
};
