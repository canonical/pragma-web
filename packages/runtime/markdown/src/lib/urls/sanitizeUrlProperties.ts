import type { Properties } from "hast";
import isUrlAttribute from "../attributes/isUrlAttribute.js";
import sanitizeUrl from "./sanitizeUrl.js";

/**
 * Return an element's properties with every attribute that may hold a URL
 * (`isUrlAttribute`: `href`, `src`, `cite`, `formAction` and the rest, in
 * any case, and any name containing `href`, `src` or `action`) passed
 * through `sanitizeUrl`, whatever the element. Other properties are returned
 * unchanged; the input is not modified.
 */
export default function sanitizeUrlProperties(
  properties: Properties,
): Properties {
  const result: Properties = { ...properties };
  for (const [name, value] of Object.entries(result)) {
    if (isUrlAttribute(name)) {
      result[name] = sanitizeUrl(String(value || ""));
    }
  }
  return result;
}
