import isUrlAttribute from "../attributes/isUrlAttribute.js";
import listUrls from "../attributes/listUrls.js";
import type { MarkdownProperties } from "../tree/types.js";
import isSafeUrl from "./isSafeUrl.js";

/**
 * Return an element's properties without every attribute that may hold a
 * URL (`isUrlAttribute`) unless every URL it holds (`listUrls`: each
 * candidate of a `srcSet`) is safe (`isSafeUrl`). Other properties are
 * returned unchanged; the input is not modified. Removed, not emptied: an
 * empty `href` links to the page itself, and React warns about an empty
 * `src` on every render.
 */
export default function sanitizeUrlMarkdownProperties(
  properties: MarkdownProperties,
): MarkdownProperties {
  const result: MarkdownProperties = { ...properties };
  for (const [name, value] of Object.entries(result)) {
    if (isUrlAttribute(name)) {
      const text = String(value || "");
      if (listUrls(name, text).every(isSafeUrl)) {
        result[name] = text;
      } else {
        delete result[name];
      }
    }
  }
  return result;
}
