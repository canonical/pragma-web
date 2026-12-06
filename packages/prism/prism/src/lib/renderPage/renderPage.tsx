import { extractPreferences } from "@canonical/react-hooks";
import {
  JSXRenderer,
  type ServerEntrypointProps,
} from "@canonical/react-ssr/renderer";
import { getRequestUrl } from "@canonical/react-ssr/server";
import type {
  AnyRoute,
  RouteMap,
  RouterDehydratedState,
} from "@canonical/router-core";
import { createRouter, resolveRoute, warmRoute } from "@canonical/router-core";
import type { ReactElement, ReactNode } from "react";
import { readLenses } from "../lens/index.js";
import type { PageData, RenderPageOptions } from "./types.js";

/**
 * How long a page may take, from the request to the end of its stream:
 * fetching the routes' data and rendering share this one budget.
 */
const DEADLINE_MS = 5_000;

/** The methods a page answers; any other gets a 405. */
const ALLOWED_METHODS = "GET, HEAD";

/**
 * Pages render per request, with the reader's stored theme: a browser may
 * keep one but must ask again, and no shared cache may keep it.
 */
const CACHE_CONTROL = "private, no-cache";

interface DocumentProps extends ServerEntrypointProps<PageData> {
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
}: DocumentProps): ReactElement {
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
 * routes' `warm`, then stream the document with the router's state and the
 * site's `data` embedded for the browser entry.
 *
 * One deadline bounds the whole answer. When the routes' `warm` has not
 * settled by then, the page fails closed with a 503: a `warm` still running
 * may be a guard about to redirect, and the page it guards must not render.
 * When the deadline passes while the page streams, the stream is cut.
 *
 * @returns The redirect, the 405 for a method other than GET and HEAD, the
 *   503 for a deadline missed while fetching, or the streamed document with
 *   its status: 404 for an address no route matches, 400 for one that does
 *   not decode.
 * @throws The request's abort reason when the client has gone before the
 *   page renders, for the server to drop.
 */
export default async function renderPage<
  const TRoutes extends RouteMap,
  const TNotFound extends AnyRoute | undefined = undefined,
  TData = unknown,
>(
  request: Request,
  {
    routes,
    notFound,
    middleware,
    Shell,
    context,
    data,
    html,
  }: RenderPageOptions<TRoutes, TNotFound, TData>,
): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { allow: ALLOWED_METHODS },
    });
  }

  const url = getRequestUrl(request);
  const deadline = AbortSignal.timeout(DEADLINE_MS);
  const signal = AbortSignal.any([request.signal, deadline]);
  // No adapter: one would start loading the address, and running every
  // `warm`, as soon as the router exists.
  const router = createRouter(routes, { notFound, middleware, context });
  // A mistake in the lenses' meta fails the first request, not a render.
  readLenses(routes, (name) => routes[name]?.render({}) ?? "");

  const answer = await warmRoute(resolveRoute(router, url), {
    signal,
    context,
    onError: (error) => {
      console.warn(`Data for ${url} failed; rendering without it.`, error);
    },
  });

  request.signal.throwIfAborted();

  if (answer.kind === "redirect") {
    return new Response(null, {
      status: answer.status,
      headers: { location: answer.location },
    });
  }

  if (deadline.aborted) {
    return new Response("Service unavailable", {
      status: 503,
      headers: { "retry-after": "5" },
    });
  }

  // An address that does not decode, or a search its route rejects, matches
  // nothing: with a not-found route, the page shows it, with the status the
  // answer decided.
  const state: RouterDehydratedState<TRoutes> | undefined =
    answer.state ??
    (notFound
      ? {
          href: notFound.url,
          kind: "not-found",
          routeId: null,
          status: answer.status,
        }
      : undefined);

  if (state) router.hydrate(state);

  const headers = {
    "content-type": "text/html; charset=utf-8",
    "cache-control": CACHE_CONTROL,
  };

  // HEAD gets GET's status and headers, decided by the same `warm`, without
  // rendering a body nobody will read.
  if (request.method === "HEAD") {
    return new Response(null, { status: answer.status, headers });
  }

  const { theme } = extractPreferences(request.headers.get("cookie"));
  const page: PageData<TData> = {
    router: state ? { ...state } : undefined,
    data: data(),
  };
  const shell = <Shell context={context} router={router} />;
  const knownTheme = theme === "light" || theme === "dark" ? theme : undefined;
  const renderer = new JSXRenderer(
    ({
      lang,
      otherHeadElements,
      scriptElements,
      linkElements,
    }: ServerEntrypointProps<PageData>) => (
      <Document
        lang={lang}
        linkElements={linkElements}
        otherHeadElements={otherHeadElements}
        scriptElements={scriptElements}
        shell={shell}
        theme={knownTheme}
      />
    ),
    page,
    { htmlString: html, statusCode: answer.status },
  );
  const stream = await renderer.renderToReadableStream(signal);

  // The deadline passed while the shell rendered: the renderer answered its
  // error page, but the page is late, not broken.
  if (deadline.aborted && renderer.statusCode === 500) {
    await stream.cancel();

    return new Response("Service unavailable", {
      status: 503,
      headers: { "retry-after": "5" },
    });
  }

  return new Response(stream, {
    status: renderer.statusCode,
    headers: { ...headers, "content-type": renderer.contentType },
  });
}
