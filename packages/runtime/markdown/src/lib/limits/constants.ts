/**
 * The longest text `readMarkdown` reads by default, in characters (UTF-16
 * code units): 64 KiB. A longer text is refused before it is parsed.
 */
export const DEFAULT_MAX_LENGTH = 65_536;

/**
 * How deep a text's Markdown syntax tree may nest by default: blockquotes,
 * lists, emphasis and tags inside one another. Deeper text is refused after
 * parsing and before any step that walks the tree recursively, so it cannot
 * overflow the stack. Ordinary prose nests a few levels; a list ten levels
 * deep is about thirty.
 */
export const DEFAULT_MAX_DEPTH = 128;

/**
 * How deep a tree `guardTree` draws: twice `DEFAULT_MAX_DEPTH`, since one
 * level of Markdown can become two of HTML (a code block is `<pre><code>`).
 * Anything deeper is refused, so drawing cannot overflow the stack either.
 */
export const MAX_TREE_DEPTH = DEFAULT_MAX_DEPTH * 2;
