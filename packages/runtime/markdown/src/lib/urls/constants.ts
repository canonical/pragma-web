/**
 * The URL protocols a link or image source may carry: `http`, `https`,
 * `irc`, `ircs`, `mailto` and `xmpp`. A URL with no protocol (relative,
 * root-relative, a bare fragment or query) is always allowed.
 *
 * The sanitising schema allows the same protocols in every URL property it
 * checks, so a URL that survives sanitising also survives the guard, and a
 * document keeps the same links whether it is sanitised or not.
 */
export const SAFE_URL_PROTOCOLS: readonly string[] = [
  "http",
  "https",
  "irc",
  "ircs",
  "mailto",
  "xmpp",
];

/** Matches one of `SAFE_URL_PROTOCOLS`, case-insensitive. */
export const SAFE_URL_PROTOCOL = new RegExp(
  `^(${SAFE_URL_PROTOCOLS.join("|")})$`,
  "i",
);

/**
 * Matches a value that starts with a scheme no attribute of a tag may
 * carry, case-insensitive, once `stripUrlWhitespace` has run:
 *
 * - `javascript:` and `vbscript:` run code;
 * - `data:` and `blob:` load a document, script or image of the author's
 *   choosing, in a frame, an object or a script element;
 * - `file:` reads from the reader's own machine.
 *
 * Other schemes either reach the network like `https:` or hand off to an
 * application the reader chooses (`tel:`, `ftp:`), and run nothing in the
 * page.
 */
export const DANGEROUS_SCHEME = /^(javascript|vbscript|data|blob|file):/i;

/**
 * The characters a browser strips from both ends of a URL before reading
 * it: C0 controls and the space.
 */
// biome-ignore lint/suspicious/noControlCharactersInRegex: these are the characters a browser strips
export const URL_EDGE_WHITESPACE = /^[\u0000-\u0020]+|[\u0000-\u0020]+$/g;

/** The characters a browser removes from anywhere in a URL: tab and newlines. */
export const URL_INNER_WHITESPACE = /[\t\n\r]/g;
