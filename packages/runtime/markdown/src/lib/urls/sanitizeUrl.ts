import isSafeUrl from "./isSafeUrl.js";

/**
 * Neutralise a URL whose protocol could run code or load a document of the
 * author's choosing: return it unchanged when `isSafeUrl` accepts it, and
 * the empty string otherwise. Applied to every URL of an HTML element, read
 * sanitised or not, so `javascript:`, `vbscript:` and `data:` URLs never
 * reach the DOM.
 */
export default function sanitizeUrl(value: string): string {
  return isSafeUrl(value) ? value : "";
}
