import type { Properties } from "hast";
import { urlAttributes } from "html-url-attributes";
import sanitizeUrl from "./sanitizeUrl.js";

/**
 * Return an element's properties with every URL attribute passed through
 * `sanitizeUrl`: `href` on a link, `src` on an image, `cite` on a quote, and
 * the other attributes HTML defines as URLs on the elements it defines them
 * for. Other properties are returned unchanged; the input is not modified.
 */
export default function sanitizeUrlProperties(
  tagName: string,
  properties: Properties,
): Properties {
  const result: Properties = { ...properties };
  for (const [attribute, tagNames] of Object.entries(urlAttributes)) {
    if (
      Object.hasOwn(result, attribute) &&
      (tagNames === null || tagNames.includes(tagName))
    ) {
      result[attribute] = sanitizeUrl(String(result[attribute] || ""));
    }
  }
  return result;
}
