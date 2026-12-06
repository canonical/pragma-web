import isUrlAttribute from "../attributes/isUrlAttribute.js";
import listUrls from "../attributes/listUrls.js";
import type { MarkdownProperties } from "../tree/types.js";
import isSafeUrl from "./isSafeUrl.js";

/**
 * Return an element's properties with every attribute that may hold a URL
 * (`isUrlAttribute`) emptied unless every URL it holds (`listUrls`: each
 * candidate of a `srcSet`) is safe (`isSafeUrl`). Other properties are
 * returned unchanged; the input is not modified.
 */
export default function sanitizeUrlMarkdownProperties(
  properties: MarkdownProperties,
): MarkdownProperties {
  const result: MarkdownProperties = { ...properties };
  for (const [name, value] of Object.entries(result)) {
    if (isUrlAttribute(name)) {
      const text = String(value || "");
      result[name] = listUrls(name, text).every(isSafeUrl) ? text : "";
    }
  }
  return result;
}
