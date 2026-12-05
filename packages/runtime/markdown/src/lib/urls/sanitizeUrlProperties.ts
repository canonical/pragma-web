import type { Properties } from "hast";
import { urlAttributes } from "html-url-attributes";
import isTagName from "../tags/isTagName.js";
import sanitizeUrl from "./sanitizeUrl.js";

/**
 * Return an element's properties with every URL attribute passed through
 * `sanitizeUrl`: `href` on a link, `src` on an image, `cite` on a quote, and
 * the other attributes HTML defines as URLs on the elements it defines them
 * for. On a tag (a name that starts with a capital letter), every one of
 * those attributes is a URL whatever the tag, since its component may pass it
 * to any element. Other properties are returned unchanged; the input is not
 * modified.
 */
export default function sanitizeUrlProperties(
  tagName: string,
  properties: Properties,
): Properties {
  const result: Properties = { ...properties };
  const isTag = isTagName(tagName);
  for (const [attribute, tagNames] of Object.entries(urlAttributes)) {
    if (
      Object.hasOwn(result, attribute) &&
      (isTag || tagNames === null || tagNames.includes(tagName))
    ) {
      result[attribute] = sanitizeUrl(String(result[attribute] || ""));
    }
  }
  return result;
}
