/**
 * Whether `error` is the abort of a request whose client went away, which a
 * server drops without logging or answering: the client is gone, so nobody
 * is left to tell. Only the abort itself counts, identified as the request
 * signal's own reason, so a real error thrown after the client left is still
 * reported.
 *
 * @param request - The request being answered, or `undefined` when it could
 *   not be read.
 * @param error - What the request's steps threw.
 */
export default function isClientAbort(
  request: Request | undefined,
  error: unknown,
): boolean {
  return request?.signal.aborted === true && error === request.signal.reason;
}
