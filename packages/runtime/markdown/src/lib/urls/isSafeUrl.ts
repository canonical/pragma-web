import { SAFE_URL_PROTOCOL } from "./constants.js";

/**
 * Tell whether a URL is relative or its protocol is in `SAFE_URL_PROTOCOL`.
 *
 * A colon after the first `/`, `?` or `#` is part of a path, query or
 * fragment, not a protocol, so `./a:b` and `#x:y` are relative. The text
 * before a protocol's colon must be the protocol exactly: a URL with a
 * space, a tab or a control character there is not safe, as the sanitiser
 * would remove it.
 */
export default function isSafeUrl(value: string): boolean {
  const colon = value.indexOf(":");
  if (colon === -1) {
    return true;
  }
  const beforeColon = value.slice(0, colon);
  return /[/?#]/.test(beforeColon) || SAFE_URL_PROTOCOL.test(beforeColon);
}
