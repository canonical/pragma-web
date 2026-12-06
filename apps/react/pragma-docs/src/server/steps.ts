import isClientAbort from "./isClientAbort.js";

/** Answer 400 to a request whose URL cannot be read (an invalid `Host`). */
export function rejectUnreadableUrl(request: Request): Response | null {
  return URL.canParse(request.url)
    ? null
    : new Response("Bad request", { status: 400 });
}

/**
 * Answer 400 to a request whose path does not decode, before any step that
 * decodes it (Vite's asset handler, the static files) throws on it.
 */
export function rejectMalformedPath(request: Request): Response | null {
  try {
    decodeURIComponent(new URL(request.url).pathname);
    return null;
  } catch {
    return new Response("Bad request", { status: 400 });
  }
}

/**
 * Answer the sitemap at `/sitemap.xml`, or pass the request on.
 *
 * @param render - Builds the sitemap renderer for the site's origin.
 */
export async function answerSitemap(
  request: Request,
  origin: string,
  render: (origin: string) => {
    renderToReadableStream(signal?: AbortSignal): Promise<ReadableStream>;
    readonly statusCode: number;
    readonly contentType: string;
  },
): Promise<Response | null> {
  if (new URL(request.url).pathname !== "/sitemap.xml") return null;

  const renderer = render(origin);
  const stream = await renderer.renderToReadableStream(request.signal);

  return new Response(stream, {
    status: renderer.statusCode,
    headers: { "content-type": renderer.contentType },
  });
}

/**
 * What a server answers when a step throws: nothing to a client that went
 * away, 400 to a path that does not decode, and otherwise 500 with no stack
 * and no message, after `report` logs the error.
 */
export function answerFailure(
  request: Request,
  error: unknown,
  report: (error: unknown) => void,
): Response {
  if (isClientAbort(request, error)) return new Response(null);

  if (error instanceof URIError) {
    return new Response("Bad request", { status: 400 });
  }

  report(error);

  return new Response("Internal server error", { status: 500 });
}
