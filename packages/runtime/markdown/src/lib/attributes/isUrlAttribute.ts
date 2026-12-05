import { URL_ATTRIBUTE_NAMES, URL_LIKE_NAME } from "./constants.js";

/**
 * Tell whether an attribute may hold a URL, and so must be guarded: any name
 * whose lower case is one HTML defines as a URL on some element, or that
 * contains `href`, `src` or `action`, in any case and on any element.
 */
export default function isUrlAttribute(name: string): boolean {
  return (
    URL_ATTRIBUTE_NAMES.has(name.toLowerCase()) || URL_LIKE_NAME.test(name)
  );
}
