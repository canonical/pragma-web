import { SAFE_URL_PROTOCOLS, SANITIZED_URL_PROPERTIES } from "./constants.js";

/**
 * Tell whether the sanitiser keeps a property's URL: a property it does not
 * check (`SANITIZED_URL_PROPERTIES`), a relative URL, or a protocol of
 * `SAFE_URL_PROTOCOLS` spelled exactly. A colon after the first `/`, `?` or
 * `#` is part of a path, query or fragment, not a protocol.
 */
export default function isSanitizedUrl(name: string, value: string): boolean {
  if (!SANITIZED_URL_PROPERTIES.has(name)) {
    return true;
  }
  const colon = value.indexOf(":");
  if (colon === -1 || /[/?#]/.test(value.slice(0, colon))) {
    return true;
  }
  return SAFE_URL_PROTOCOLS.includes(value.slice(0, colon));
}
