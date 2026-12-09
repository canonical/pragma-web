import { type MarkdownContent, readMarkdown } from "@canonical/markdown-core";

/** Long enough to fill the three clamped lines at every entry width. */
const TEASER_MAX_LENGTH = 280;

/** Block-level tags whose text is separated from the next block's. */
const BLOCK_TAGS = new Set([
  "p",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "blockquote",
  "pre",
  "td",
  "th",
  "dt",
  "dd",
  "br",
]);

const collectText = (nodes: readonly MarkdownContent[]): string =>
  nodes
    .map((node) => {
      if (node.type === "text") return node.value;
      const text = collectText(node.children);
      return BLOCK_TAGS.has(node.tagName) ? ` ${text} ` : text;
    })
    .join("");

/**
 * A component summary as a plain-text teaser: the Markdown read into a tree
 * and flattened to its text (a link keeps its text, never its address as
 * markup), whitespace collapsed, and cut at a word boundary past
 * `TEASER_MAX_LENGTH` — the entry's three-line clamp does the visible cut.
 */
const toTeaser = (markdown: string): string => {
  const { tree } = readMarkdown(markdown);
  const text = collectText(tree.children).replaceAll(/\s+/g, " ").trim();
  if (text.length <= TEASER_MAX_LENGTH) return text;
  const cut = text.slice(0, TEASER_MAX_LENGTH);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
};

export default toTeaser;
