import { extractPreferences } from "@canonical/react-hooks";
import {
  JSXRenderer,
  type ServerEntrypointProps,
} from "@canonical/react-ssr/renderer";
import { getRequestUrl } from "@canonical/react-ssr/server";
import type { AnyRoute, RouteMap } from "@canonical/router-core";
import { createRouter, resolveRoute, warmRoute } from "@canonical/router-core";
import type { ReactElement, ReactNode } from "react";
import type { RecordMap } from "relay-runtime/store/RelayStoreTypes.js";
import type { PageData, RenderPageOptions } from "./types.js";

/** How long the page waits for its routes' data before rendering without it. */
const WARM_TIMEOUT_MS = 5_000;

interface DocumentProps {
  /** The stored theme, when it is one the design system knows. */
  readonly theme: "light" | "dark" | undefined;
  /** The site's root component, ready to render. */
  readonly shell: ReactNode;
}

/**
 * The whole document around the site. `<html>` carries the stored theme, so
 * the first paint does not flash; React hydrates only `#root`, so the
 * browser's theme switch on `<html>` never mismatches.
 */
function Document({
  lang,
  otherHeadElements,
  scriptElements,
  linkElements,
  theme,
  shell,
}: ServerEntrypointProps<PageData> & DocumentProps): ReactElement {
  return (
    <html className={theme} lang={lang}>
      <head>
        {otherHeadElements}
        {scriptElements}
        {linkElements}
      </head>
      <body>
        <div id="root">{shell}</div>
      </body>
    </html>
  );
}

/**
 * Render the page for a request, as one step of the site's server: decide
 * the redirect or the status from the route table, wait for the matched
 * routes' `warm` to fetch their data into the site's Relay environment, then
 * stream the document with the router's state and the fetched records
 * embedded for the browser entry.
 *
 * @returns The redirect, or the streamed document with its status: 404 for
 *   an address no route matches, 400 for one that does not decode.
 */
export default async function renderPage<
  const TRoutes extends RouteMap,
  const TNotFound extends AnyRoute | undefined = undefined,
>(
  request: Request,
  {
    routes,
    notFound,
    middleware,
    Shell,
    environment,
    html,
  }: RenderPageOptions<TRoutes, TNotFound>,
): Promise<Response> {
  const url = getRequestUrl(request);
  const context = { environment };
  // No adapter: one would start loading the address, and running every
  // `warm`, as soon as the router exists.
  const router = createRouter(routes, {
    middleware,
    notFound: notFound as TNotFound,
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

  if (answer.kind === "redirect") {
    return new Response(null, {
      status: answer.status,
      headers: { location: answer.location },
    });
  }

  // An address that does not decode matches nothing: with a not-found
  // route, the page shows it, with the status the answer decided.
  const state =
    answer.state ??
    (notFound
      ? {
          href: notFound.url,
          kind: "not-found" as const,
          routeId: null,
          status: answer.status,
        }
      : undefined);

  if (state) router.hydrate(state);

  const { theme } = extractPreferences(request.headers.get("cookie"));
  const data: PageData = {
    router: state ? { ...state } : undefined,
    records: environment.getStore().getSource().toJSON() as RecordMap,
  };

  const page: DocumentProps = {
    theme: theme === "light" || theme === "dark" ? theme : undefined,
    shell: <Shell environment={environment} router={router} />,
  };
  const renderer = new JSXRenderer(
    (props: ServerEntrypointProps<PageData>) => (
      <Document {...props} {...page} />
    ),
    data,
    {
      htmlString: html,
      statusCode: answer.status,
    },
  );
  const stream = await renderer.renderToReadableStream(request.signal);

  return new Response(stream, {
    status: renderer.statusCode,
    headers: { "content-type": renderer.contentType },
  });
}
