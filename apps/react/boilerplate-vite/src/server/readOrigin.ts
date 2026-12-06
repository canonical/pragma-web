/**
 * The site's own origin, read once when a server starts: `ORIGIN` when it is
 * set, `http://localhost:<port>` otherwise. The preference forms judge a
 * same-origin `Referer` and `Secure` cookies from it, and the sitemap makes
 * its `<loc>` URLs absolute with it.
 *
 * @param configured - The `ORIGIN` environment variable, if set.
 * @param port - The port the server listens on, for the local default.
 * @returns The origin, e.g. `https://example.com`. A path, query or fragment
 *   in `ORIGIN` is dropped, with a warning.
 * @throws When `ORIGIN` is not an absolute `http:` or `https:` URL, so a
 *   misconfigured server stops at start instead of failing each request.
 */
export default function readOrigin(
  configured: string | undefined,
  port: number | string,
): string {
  const value = configured ?? `http://localhost:${port}`;
  const url = URL.canParse(value) ? new URL(value) : null;

  if (url?.protocol !== "http:" && url?.protocol !== "https:") {
    throw new Error(
      `ORIGIN must be an absolute http or https URL, such as https://example.com; got "${value}".`,
    );
  }

  if (url.href !== `${url.origin}/`) {
    console.warn(
      `ORIGIN "${value}" names more than an origin; using ${url.origin}.`,
    );
  }

  return url.origin;
}
