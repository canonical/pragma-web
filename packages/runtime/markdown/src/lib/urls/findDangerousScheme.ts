import { DANGEROUS_SCHEME } from "./constants.js";
import stripUrlWhitespace from "./stripUrlWhitespace.js";

/**
 * Return the dangerous scheme a value starts with, in lower case
 * (`javascript`, `vbscript`, `data`, `blob` or `file`), once stripped the way
 * a browser strips a URL, or `undefined` when it starts with none. Any value
 * a component passes on may end up as a URL, so this is checked whatever the
 * attribute's name.
 */
export default function findDangerousScheme(value: string): string | undefined {
  return DANGEROUS_SCHEME.exec(stripUrlWhitespace(value))?.[1]?.toLowerCase();
}
