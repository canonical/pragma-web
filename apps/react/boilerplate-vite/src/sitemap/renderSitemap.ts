/**
 * Renders `/sitemap.xml` from the route getters (`getSitemapItems`), with
 * `<loc>` URLs made absolute against the site's origin: `ORIGIN`, the same
 * setting the servers use, or localhost on `PORT`.
 */
import { SitemapRenderer } from "@canonical/react-ssr/renderer";
import readOrigin from "../server/readOrigin.js";
import getSitemapItems from "./getSitemapItems.js";

const baseUrl = readOrigin(process.env.ORIGIN, process.env.PORT ?? 5174);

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
