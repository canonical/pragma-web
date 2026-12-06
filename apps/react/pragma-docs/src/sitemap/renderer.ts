import { SitemapRenderer } from "@canonical/react-ssr/renderer";
import getSitemapItems from "./getSitemapItems.js";

/**
 * The sitemap of the site at `origin`, which makes each `<loc>` absolute.
 *
 * @param origin - The site's origin, as `readOrigin` read it at start.
 */
export default function createSitemapRenderer(origin: string) {
  return new SitemapRenderer([getSitemapItems], { baseUrl: origin });
}
