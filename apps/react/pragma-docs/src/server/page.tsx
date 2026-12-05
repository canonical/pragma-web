// Styles first: the order the bundler evaluates style imports in is the order
// the rules are emitted in. The design system's layers reach the browser
// through the client bundle's stylesheet, which the page links.
import "../styles/app.css";
import { renderPage } from "@canonical/prism/server";
import { resolveGraphqlUrl } from "#graphql-endpoint";
import { createEnvironment } from "#relay";
import { appRoutes, middleware, notFoundRoute } from "../routes.js";
import Shell from "../Shell.js";

/**
 * Marks the server's own requests to the graph, which logs `ssr` or `client`
 * from it: that is how the end-to-end suite proves a server-rendered page
 * made no request from the browser.
 */
const SSR_HEADERS = { "x-pragma-ssr": "1" } as const;

/**
 * The page step of the site's servers: one Relay environment per request,
 * posting to the graph server, and Prism's `renderPage` for the rest.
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
  return renderPage(request, {
    routes: appRoutes,
    notFound: notFoundRoute,
    middleware,
    Shell,
    environment: createEnvironment({
      graphqlUrl: resolveGraphqlUrl(),
      headers: SSR_HEADERS,
    }),
    html,
  });
}
