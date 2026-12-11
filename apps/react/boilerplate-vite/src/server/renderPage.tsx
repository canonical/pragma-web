// Styles first, for the same reason as in the client entry: the order the
// bundler evaluates style imports in is the order the rules are emitted in.
// The server build only needs the application's own sheet — the design
// system's layers reach the browser through the client bundle's stylesheet,
// which the renderer links from the built HTML.
import "../styles/app.css";
import { getDocumentAttributes, negotiateLocale } from "@canonical/i18n-core";
import { extractPreferences } from "@canonical/react-hooks";
import {
  JSXRenderer,
  type ServerEntrypointProps,
} from "@canonical/react-ssr/renderer";
import { getRequestUrl } from "@canonical/react-ssr/server";
import { createRouter, resolveRoute, warmRoute } from "@canonical/router-core";
import { i18nConfig } from "#i18n";
import { createServerEnvironment, readGraphqlUrl } from "#relay";
import { appRoutes, middleware, notFoundRoute } from "../routes.js";
import Shell, { type ShellProps } from "../Shell.js";
import type { InitialData } from "../types.js";

/** How long the page waits for its route's data before rendering without it. */
const WARM_TIMEOUT_MS = 5_000;

/**
 * Render the page for a request: decide the redirect or status, fetch the
 * route's data by running its `warm`, then stream the HTML with the data the
 * browser hydrates from.
 *
 * @param request - The page request.
 * @param htmlString - The HTML shell whose script and link tags the page
 *   carries: `index.html` as Vite transforms it in development, the built
 *   `dist/client/index.html` in production.
 * @returns The redirect, or the streamed document with its status.
 * @throws The request's abort reason when the client has gone before the
 *   page renders.
 */
export default async function renderPage(
  request: Request,
  htmlString: string,
): Promise<Response> {
  const url = getRequestUrl(request);
  const graphqlUrl = readGraphqlUrl();
  const { environment, readRecords } = createServerEnvironment({ graphqlUrl });
  const context = { environment };
  // No adapter: a router with one would start loading the URL, and running
  // every `warm`, as soon as it is created.
  const router = createRouter(appRoutes, {
    middleware,
    notFound: notFoundRoute,
    context,
  });

  const answer = await warmRoute(resolveRoute(router, url), {
    signal: AbortSignal.any([
      request.signal,
      AbortSignal.timeout(WARM_TIMEOUT_MS),
    ]),
    context,
    // The page still renders; the browser fetches what is missing.
    onError: (error) => {
      console.warn(`Data for ${url} failed; rendering without it.`, error);
    },
  });

  // The client went away while the data loaded: rendering would only fail
  // on the aborted signal. The abort is thrown for the server to drop.
  request.signal.throwIfAborted();

  if (answer.kind === "redirect") {
    return new Response(null, {
      status: answer.status,
      headers: { location: answer.location },
    });
  }

  if (answer.state) router.hydrate(answer.state);

  const cookie = request.headers.get("cookie");
  const { theme } = extractPreferences(cookie);
  const locale = negotiateLocale(i18nConfig, {
    cookieHeader: cookie,
    acceptLanguage: request.headers.get("accept-language"),
  });
  const initialData: InitialData = {
    locale,
    // The cookie is client-controlled, so only a known theme reaches the page.
    theme: theme === "light" || theme === "dark" ? theme : undefined,
    graphqlUrl,
    // Spread into a plain object: the route map's state widens to the
    // serialized shape the client router takes.
    router: answer.state ? { ...answer.state } : undefined,
    relay: { records: readRecords() },
  };
  const shell: ShellProps = {
    environment,
    router,
    locale,
    theme: initialData.theme,
  };
  const renderer = new JSXRenderer(
    (props: ServerEntrypointProps<InitialData>) => (
      <Document {...props} shell={shell} />
    ),
    initialData,
    { htmlString, defaultLocale: locale, statusCode: answer.status },
  );
  const stream = await renderer.renderToReadableStream(request.signal);

  return new Response(stream, {
    status: renderer.statusCode,
    headers: { "content-type": renderer.contentType },
  });
}

/**
 * The whole HTML document around the application.
 *
 * `<html lang dir>` is right on first paint for assistive technology and
 * right-to-left locales. The root carries the context (`app`), the density
 * (`comfortable`) and the stored theme, so the first paint does not flash;
 * React hydrates only `#root`, so the browser's theme switch on `<html>`
 * never mismatches. `index.html` carries the same classes for the
 * client-only build.
 */
function Document({
  shell,
  scriptElements,
  linkElements,
  otherHeadElements,
}: ServerEntrypointProps<InitialData> & { readonly shell: ShellProps }) {
  const { lang, dir } = getDocumentAttributes(i18nConfig, shell.locale);

  return (
    <html
      lang={lang}
      dir={dir}
      className={["app comfortable", shell.theme].filter(Boolean).join(" ")}
    >
      <head>
        {otherHeadElements}
        {scriptElements}
        {linkElements}
      </head>
      <body>
        <div id="root">
          <Shell {...shell} />
        </div>
      </body>
    </html>
  );
}
