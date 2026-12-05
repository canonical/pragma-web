import { CANONICAL_TAG_ATTRIBUTE } from "./constants.js";
import isRefusedName from "./isRefusedName.js";
import isShadowingName from "./isShadowingName.js";

/**
 * Say what is wrong with an attribute on a tag, or return `undefined` when a
 * tag may carry it. A tag's attribute must be spelled canonically (lower
 * camel case, or a lower-case `data-` or `aria-` name), must not be refused
 * (`isRefusedName`), and an `id` or `name` must contain a hyphen. Reading
 * reports the problem as an error; drawing drops the attribute.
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
  return undefined;
}
