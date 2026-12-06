import type { MarkdownLimits } from "./types.js";

/**
 * The limits `readMarkdown` applies unless told otherwise: 64 KiB of text,
 * and 128 levels of nesting, which no real document comes near (60 real
 * READMEs and changelogs nest at most 12 levels) while keeping every step
 * that walks the tree far from the end of the stack.
 */
export const DEFAULT_LIMITS: Readonly<MarkdownLimits> = {
  maxLength: 65_536,
  maxDepth: 128,
};

/**
 * How deep a tree `guardTree` draws: twice the default reading depth, since
 * tags folded around blocks add their own levels. Anything deeper is
 * refused, so drawing cannot overflow the stack either.
 */
export const MAX_TREE_DEPTH = DEFAULT_LIMITS.maxDepth * 2;

/**
 * How many nodes `guardTree` draws: four for each character of the longest
 * text read by default. The densest text measured makes three nodes a
 * character (each `>` of a quote opens one, with its two line endings), and
 * markdown-it fills in at most 65,536 missing table cells, so no tree the
 * reader returns within the default limits comes near it. A stored tree
 * that holds more, as one whose nodes are shared and so repeat, is cut
 * short there, so drawing it takes time linear in what is drawn.
 */
export const MAX_TREE_NODES = DEFAULT_LIMITS.maxLength * 4;
