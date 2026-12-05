import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";

/**
 * Turn a Node request into a Fetch API `Request`, so a Node server (Express,
 * `node:http`) can call the same request steps a Fetch server (`Bun.serve`,
 * Deno, Workers) calls.
 *
 * The URL is `origin` followed by the request path, so neither the `Host`
 * header nor a path such as `//evil.com/x` can name another host, and the
 * scheme is the one the server file states: pass `https://…` when the site
 * is served over HTTPS (behind a proxy too), which is what lets a step mark
 * cookies `Secure` and recognise a same-origin `Referer`. No `X-Forwarded-*`
 * header is read. The headers are copied, the body streams through for
 * methods that carry one, and the signal aborts when the client goes away
 * before `response` finishes.
 *
 * @param request - The Node request.
 * @param response - The Node response the answer will be written to.
 * @param origin - The site's own origin, e.g. `https://example.com`.
 * @returns The equivalent Fetch request.
 * @throws URIError when the request target is not a path (an absolute-form
 *   or `*` target), which a server answers with 400.
 *
 * @example
 * ```ts
 * const origin = process.env.ORIGIN ?? `http://localhost:${port}`;
 * app.use(async (req, res) => {
 *   const request = toFetchRequest(req, res, origin);
 *   await sendFetchResponse(res, await renderPage(request));
 * });
 * ```
 */
export function toFetchRequest(
  request: IncomingMessage,
  response: ServerResponse,
  origin: string,
): Request {
  const target = request.url ?? "/";

  if (!target.startsWith("/")) {
    throw new URIError(`The request target ${target} is not a path.`);
  }

  const headers = new Headers();

  for (const [name, value] of Object.entries(request.headers)) {
    for (const item of [value ?? []].flat()) headers.append(name, item);
  }

  const controller = new AbortController();
  response.on("close", () => {
    if (!response.writableFinished) controller.abort();
  });

  const method = request.method ?? "GET";
  const hasBody = method !== "GET" && method !== "HEAD";

  return new Request(new URL(`${new URL(origin).origin}${target}`), {
    method,
    headers,
    signal: controller.signal,
    ...(hasBody
      ? {
          body: Readable.toWeb(request) as ReadableStream<Uint8Array>,
          duplex: "half",
        }
      : {}),
  } as RequestInit);
}
