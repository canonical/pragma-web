import type { MarkdownLimits } from "./types.js";

/**
 * The limits `readMarkdown` applies unless told otherwise. The structural
 * bounds leave 3 to 16 times the room that 60 real READMEs and changelogs
 * needed, none of which they refuse; see `MarkdownLimits` for what each one
 * stops.
 */
export const DEFAULT_LIMITS: Readonly<MarkdownLimits> = {
  maxLength: 262_144,
  maxDepth: 128,
  maxDelimiterRun: 16,
  maxEmphasisRuns: 256,
  maxBracketDepth: 16,
  maxQuoteDepth: 16,
  maxListDepth: 16,
  maxTagDepth: 32,
  maxFootnotes: 500,
  maxSetextHeadings: 64,
  maxBlockquotes: 64,
};

/**
 * How deep a tree `guardTree` draws: twice the default reading depth, since
 * one level of Markdown can become two of HTML (a code block is
 * `<pre><code>`). Anything deeper is refused, so drawing cannot overflow the
 * stack either.
 */
export const MAX_TREE_DEPTH = DEFAULT_LIMITS.maxDepth * 2;
