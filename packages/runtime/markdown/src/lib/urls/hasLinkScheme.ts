import { LINK_SCHEME } from "./constants.js";

/**
 * Tell whether a link's URL uses one of the extra schemes a caller lists,
 * in lower case: its text before the first `:` must be that scheme's name
 * exactly, in any case, with no whitespace or control character a browser
 * would strip.
 */
export default function hasLinkScheme(
  url: string,
  schemes: ReadonlySet<string>,
): boolean {
  const colon = url.indexOf(":");
  const scheme = url.slice(0, colon).toLowerCase();
  return colon > 0 && LINK_SCHEME.test(scheme) && schemes.has(scheme);
}
