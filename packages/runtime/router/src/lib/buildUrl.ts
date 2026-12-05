import { ROUTER_LOCAL_BASE } from "./constants.js";

/**
 * Normalise a string or URL to a URL object.
 *
 * Absolute URLs and URL instances pass through unchanged. Bare pathnames
 * (e.g. "/users/42") are resolved against `ROUTER_LOCAL_BASE` so they can
 * be parsed without requiring a real browser origin. A path is always read
 * as a path: one starting with `//` (a request for `//evil.com/x`) is not
 * taken as a host.
 *
 * The returned URL is **not** cloned — callers that need an independent copy
 * must wrap the result in `new URL(url.href)`.
 */
export default function buildUrl(input: string | URL): URL {
  if (input instanceof URL) {
    return input;
  }

  if (input.startsWith("http://") || input.startsWith("https://")) {
    return new URL(input);
  }

  if (input.startsWith("/")) {
    return new URL(`${new URL(ROUTER_LOCAL_BASE).origin}${input}`);
  }

  return new URL(input, ROUTER_LOCAL_BASE);
}
