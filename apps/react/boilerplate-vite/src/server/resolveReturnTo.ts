/**
 * Where a preference form sends the reader back to: the referring page's
 * path when the referer is on `origin`, the home page otherwise.
 *
 * `origin` is the site's own, as the server file states it, never one read
 * from the request. The answer is always a path on this site, so even a
 * referer that fooled the comparison could not send the reader elsewhere.
 */
export default function resolveReturnTo(
  referer: string | null | undefined,
  origin: string,
): string {
  if (!referer) return "/";

  try {
    const previous = new URL(referer);

    if (previous.origin !== origin) return "/";

    // A path starting with // would read as another host in a Location.
    const path = `${previous.pathname}${previous.search}${previous.hash}`;

    return path.startsWith("//") ? "/" : path;
  } catch {
    return "/";
  }
}
