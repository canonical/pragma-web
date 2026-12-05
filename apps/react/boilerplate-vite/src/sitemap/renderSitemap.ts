/**
 * Renders `/sitemap.xml` from the route getters (`getSitemapItems`), with
 * `<loc>` URLs made absolute against the site's origin, which the server
 * passes in after checking it at start.
 */
import { SitemapRenderer } from "@canonical/react-ssr/renderer";
import getSitemapItems from "./getSitemapItems.js";

/**
 * Answer a request for `/sitemap.xml`, or resolve `null` for any other path.
 *
 * A new `SitemapRenderer` per request: it sets its status while rendering, so
 * a shared one could mix up concurrent requests.
 */
export default async function renderSitemap(
  request: Request,
  origin: string,
): Promise<Response | null> {
  if (new URL(request.url).pathname !== "/sitemap.xml") return null;

  const renderer = new SitemapRenderer([getSitemapItems], {
    baseUrl: origin,
  });
  const stream = await renderer.renderToReadableStream(request.signal);

  return new Response(stream, {
    status: renderer.statusCode,
    headers: { "content-type": renderer.contentType },
  });
}
