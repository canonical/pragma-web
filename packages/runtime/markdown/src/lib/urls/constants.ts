/**
 * The URL protocols a link or image source may carry: `http`, `https`,
 * `irc`, `ircs`, `mailto` and `xmpp`, case-insensitive. A URL with no
 * protocol (relative, root-relative, a bare fragment or query) is always
 * allowed.
 *
 * These are the protocols the sanitiser's GitHub-like schema allows in links,
 * so a URL that survives sanitising also survives the guard, and a document
 * keeps the same links whether it is sanitised or not.
 */
export const SAFE_URL_PROTOCOL = /^(https?|ircs?|mailto|xmpp)$/i;
