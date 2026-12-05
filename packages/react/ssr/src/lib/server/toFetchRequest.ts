import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";

/**
 * Turn a Node request into a Fetch API `Request`, so a Node server (Express,
 * `node:http`) can call the same request steps a Fetch server (`Bun.serve`,
 * Deno, Workers) calls.
 *
 * The URL is built from the `Host` header and the request path, the headers
 * are copied, the body streams through for methods that carry one, and the
 * signal aborts when the client goes away before `response` finishes.
 *
 * @param request - The Node request.
 * @param response - The Node response the answer will be written to.
 * @returns The equivalent Fetch request.
 *
 * @example
 * ```ts
 * app.use(async (req, res) => {
 *   await sendFetchResponse(res, await renderPage(toFetchRequest(req, res)));
 * });
 * ```
 */
export function toFetchRequest(
  request: IncomingMessage,
  response: ServerResponse,
): Request {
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

  return new Request(
    new URL(
      request.url ?? "/",
      `http://${request.headers.host ?? "localhost"}`,
    ),
    {
      method,
      headers,
      signal: controller.signal,
      ...(hasBody
        ? {
            body: Readable.toWeb(request) as ReadableStream<Uint8Array>,
            duplex: "half",
          }
        : {}),
    } as RequestInit,
  );
}
