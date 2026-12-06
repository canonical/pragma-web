/** The depth of each heading element, keyed by its tag name. */
export const HEADING_DEPTHS = {
  h1: 1,
  h2: 2,
  h3: 3,
  h4: 4,
  h5: 5,
  h6: 6,
} as const;

/**
 * The prefix every heading id carries: `# Hello world` gets the id
 * `user-content-hello-world`.
 *
 * Markdown is often written by someone other than the page's author, so its
 * ids share a namespace with nothing on the page. `user-content-` is the
 * prefix GitHub uses for rendered content and the one GFM footnote ids carry.
 * A hyphenated id is never exposed as a bare global variable, so a heading
 * cannot clobber a global the page's scripts rely on. A heading has the
 * same id whether the document was read sanitised or not, and whether it
 * was read as Markdown or compiled from MDX.
 */
export const HEADING_ID_PREFIX = "user-content-";

/**
 * Matches an id prefix: a letter, then letters, digits, `_` and `-`, ending
 * with `-`, so a prefix and a heading's slug never run together into the id
 * another prefix gives another heading.
 */
export const ID_PREFIX = /^[A-Za-z][\w-]*-$/;
