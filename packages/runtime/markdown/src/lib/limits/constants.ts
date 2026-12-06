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
