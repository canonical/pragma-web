import { URL_EDGE_WHITESPACE, URL_INNER_WHITESPACE } from "./constants.js";

/**
 * Strip a value the way a browser does before reading it as a URL: C0
 * controls and spaces from both ends, and tabs and newlines from anywhere,
 * so `" \tjava\nscript:x"` reads as `javascript:x`.
 */
export default function stripUrlWhitespace(value: string): string {
  return value
    .replace(URL_EDGE_WHITESPACE, "")
    .replace(URL_INNER_WHITESPACE, "");
}
