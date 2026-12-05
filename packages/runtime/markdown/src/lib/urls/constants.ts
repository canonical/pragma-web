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
