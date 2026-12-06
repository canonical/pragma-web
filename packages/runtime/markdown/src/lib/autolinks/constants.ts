/**
 * Characters that may end a literal autolink's URL without belonging to it
 * (`?`, `!`, `.`, `,`, `:`, `*`, `_`, `~`, quotes, a closing parenthesis),
 * by character code.
 */
export const TRAIL_CHARACTERS: ReadonlySet<number> = new Set([
  33, 34, 39, 41, 42, 44, 46, 58, 59, 63, 95, 126,
]);

/**
 * Characters at which a literal autolink's path checks whether the rest is
 * a trail: the trail characters, `&`, `<` and `]`, by character code.
 */
export const PATH_PUNCTUATION: ReadonlySet<number> = new Set([
  33, 34, 38, 39, 41, 42, 44, 46, 58, 59, 60, 63, 93, 95, 126,
]);

/**
 * Characters a `www.` autolink may follow, by character code: `(`, `*`, `_`
 * and `~`, besides spaces, tabs and line endings, as the GFM specification
 * says.
 */
export const WWW_PREVIOUS: ReadonlySet<number> = new Set([
  9, 10, 13, 32, 40, 42, 95, 126,
]);

/**
 * Characters no URL autolink may follow, by character code: `[` and `]`.
 * The GFM specification lets an autolink follow none of them, and GitHub
 * links none there.
 */
export const BRACKETS: ReadonlySet<number> = new Set([91, 93]);

/** Unicode whitespace. */
export const UNICODE_WHITESPACE = /\s/;

/** Unicode punctuation and symbols. */
export const UNICODE_PUNCTUATION = /[\p{P}\p{S}]/u;

/**
 * Characters a URL found in plain text leaves out at its end, by character
 * code: `!`, `"`, `&`, `'`, `)`, `,`, `.`, `:`, `;`, `<`, `>`, `?`, `]` and
 * `}`, unless a `)` closes a `(` of the URL.
 */
export const URL_TRAIL_CHARACTERS: ReadonlySet<number> = new Set([
  33, 34, 38, 39, 41, 44, 46, 58, 59, 60, 62, 63, 93, 125,
]);
