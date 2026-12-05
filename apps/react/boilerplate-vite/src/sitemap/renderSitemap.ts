/**
 * Renders `/sitemap.xml` from the route getters (`getSitemapItems`) and the
 * site's canonical base URL. Set `BASE_URL` (e.g. `https://example.com`) in
 * production so relative `loc` values resolve to absolute, crawlable URLs.
 */
import { SitemapRenderer } from "@canonical/react-ssr/renderer";
import getSitemapItems from "./getSitemapItems.js";

/** The sitemap's base: an absolute `BASE_URL`, or localhost on `PORT`, so a
 * local server's `<loc>` URLs point at itself. An empty or relative
 * `BASE_URL` (such as the `"/"` some tooling injects) is not a valid base. */
const fromEnv = process.env.BASE_URL;
const baseUrl =
  fromEnv && URL.canParse(fromEnv)
    ? fromEnv
    : `http://localhost:${process.env.PORT ?? 5174}`;

/**
 * Answer a request for `/sitemap.xml`, or resolve `null` for any other path.
 *
 * A new `SitemapRenderer` per request: it sets its status while rendering, so
 * a shared one could mix up concurrent requests.
 */
export default async function renderSitemap(
  request: Request,
): Promise<Response | null> {
  if (new URL(request.url).pathname !== "/sitemap.xml") return null;

  const renderer = new SitemapRenderer([getSitemapItems], { baseUrl });
  const stream = await renderer.renderToReadableStream(request.signal);

  return new Response(stream, {
    status: renderer.statusCode,
    headers: { "content-type": renderer.contentType },
  });
}
