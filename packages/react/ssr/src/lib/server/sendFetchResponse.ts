import type { ServerResponse } from "node:http";

/**
 * Write a Fetch API `Response` to a Node response: its status, its headers
 * (each `Set-Cookie` kept separate) and its body, streamed as it arrives.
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
    for await (const chunk of answer.body) response.write(chunk);
  }

  response.end();
}
