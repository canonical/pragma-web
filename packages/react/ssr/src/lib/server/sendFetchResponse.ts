import { once } from "node:events";
import type { ServerResponse } from "node:http";

/**
 * Write a Fetch API `Response` to a Node response: its status, its headers
 * (each `Set-Cookie` kept separate) and its body, streamed as it arrives and
 * paused while the connection's buffer is full.
 *
 * If the body fails once the headers are sent, the status can no longer
 * change: the error is thrown, and the caller's error handler should end the
 * connection (`response.destroy()`) when `response.headersSent`.
 *
 * @param response - The Node response to write to.
 * @param answer - The Fetch response a request step returned.
 * @returns Once the body has been written and the response ended.
 *
 * @example
 * ```ts
 * await sendFetchResponse(res, await renderPage(toFetchRequest(req, res)));
 * ```
 */
export async function sendFetchResponse(
  response: ServerResponse,
  answer: Response,
): Promise<void> {
  response.statusCode = answer.status;

  for (const [name, value] of answer.headers) {
    if (name !== "set-cookie") response.setHeader(name, value);
  }

  const cookies = answer.headers.getSetCookie();
  if (cookies.length > 0) response.setHeader("set-cookie", cookies);

  if (answer.body) {
    for await (const chunk of answer.body) {
      if (!response.write(chunk)) await once(response, "drain");
    }
  }

  response.end();
}
