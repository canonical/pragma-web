import { SAFE_URL_PROTOCOL } from "./constants.js";

/**
 * Neutralise a URL whose protocol could run code or load a document of the
 * author's choosing: return it unchanged when it is relative or its protocol
 * is in `SAFE_URL_PROTOCOL`, and the empty string otherwise.
 *
 * A colon after the first `/`, `?` or `#` is part of a path, query or
 * fragment, not a protocol, so `./a:b` and `#x:y` are relative. Applied to
 * every URL attribute when drawing, sanitised or not, so `javascript:`,
 * `vbscript:` and `data:` URLs never reach the DOM.
 */
export default function sanitizeUrl(value: string): string {
  const colon = value.indexOf(":");
  if (colon === -1) {
    return value;
  }
  const beforeColon = value.slice(0, colon);
  if (/[/?#]/.test(beforeColon) || SAFE_URL_PROTOCOL.test(beforeColon)) {
    return value;
  }
  return "";
}
