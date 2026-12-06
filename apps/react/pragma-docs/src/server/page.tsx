// Styles first: the order the bundler evaluates style imports in is the order
// the rules are emitted in. The design system's layers reach the browser
// through the client bundle's stylesheet, which the page links.
import "../styles/app.css";
import { renderPage } from "@canonical/prism/server";
import { resolveGraphqlUrl } from "#graphql-endpoint";
import { createServerEnvironment } from "#relay";
import { appRoutes, notFoundRoute } from "../routes.js";
import Shell from "../Shell.js";
import type { SitePageData } from "../types.js";

/**
 * The page step of the site's servers: one Relay environment per request,
 * posting to the graph server and capturing its clean answers, and Prism's
 * `renderPage` for the rest. What crosses to the browser is the answers the
 * environment captured, never its store.
 *
 * @param request - The page request.
 * @param html - The HTML page whose script and link tags the response
 *   carries: `index.html` as Vite transforms it in development, the built
 *   `dist/client/index.html` in production.
 */
export default function page(
  request: Request,
  html: string,
): Promise<Response> {
  const { environment, readRecords } = createServerEnvironment({
    graphqlUrl: resolveGraphqlUrl(),
  });

  return renderPage(request, {
    routes: appRoutes,
    notFound: notFoundRoute,
    Shell,
    context: { environment },
    // The server's endpoint may be an internal address: it stays here. The
    // browser posts to the endpoint its build names.
    data: (): SitePageData => ({ records: readRecords() }),
    html,
  });
}
