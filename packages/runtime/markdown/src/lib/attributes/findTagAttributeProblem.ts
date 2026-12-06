import findDangerousScheme from "../urls/findDangerousScheme.js";
import { isSafeUrl } from "../urls/index.js";
import { CANONICAL_TAG_ATTRIBUTE } from "./constants.js";
import isRefusedName from "./isRefusedName.js";
import isShadowingName from "./isShadowingName.js";
import isUrlAttribute from "./isUrlAttribute.js";
import listUrls from "./listUrls.js";

/**
 * Say what is wrong with an attribute on a tag, or return `undefined` when a
 * tag may carry it. Reading reports the problem as an error, and the text is
 * read as plain Markdown; drawing drops the attribute. Nothing is emptied.
 *
 * - The name must be spelled canonically: lower camel case, or a lower-case
 *   `data-` or `aria-` name.
 * - The name must not be refused (`isRefusedName`).
 * - An `id` or `name` must contain a hyphen.
 * - A string value must not start with a dangerous scheme
 *   (`findDangerousScheme`), whatever the name, since a component may pass
 *   any prop on as a URL.
 * - A name that may hold a URL (`isUrlAttribute`) must hold only relative
 *   URLs or URLs with a safe protocol (`isSafeUrl`), each candidate of a
 *   `srcSet` included.
 */
export default function findTagAttributeProblem(
  name: string,
  value: unknown,
): string | undefined {
  if (!CANONICAL_TAG_ATTRIBUTE.test(name)) {
    return `Attribute \`${name}\` must be spelled in lower camel case, such as \`href\` or \`iconSet\`, or as a lower-case \`data-\` or \`aria-\` name`;
  }
  if (isRefusedName(name)) {
    return `Attribute \`${name}\` is not allowed`;
  }
  if (isShadowingName(name, value)) {
    return `Attribute \`${name}\` must contain a hyphen, so it cannot shadow a global`;
  }
  if (typeof value !== "string") {
    return undefined;
  }
  const scheme = findDangerousScheme(value);
  if (scheme !== undefined) {
    return `Attribute \`${name}\` must not start with \`${scheme}:\`, which can run code or load a document`;
  }
  if (isUrlAttribute(name) && !listUrls(name, value).every(isSafeUrl)) {
    return `Attribute \`${name}\` must hold a relative URL or one using http, https, irc, ircs, mailto or xmpp`;
  }
  return undefined;
}
