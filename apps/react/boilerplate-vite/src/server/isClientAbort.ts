/** The fields of a thrown value that tell a closed connection apart. */
interface Thrown {
  readonly name?: unknown;
  readonly code?: unknown;
  readonly cause?: unknown;
}

/** Whether `error`, or an error it was caused by, ended a client's stream. */
function isStreamAbort(error: unknown, reason: unknown): boolean {
  for (
    let current = error, depth = 0;
    current !== null && typeof current === "object" && depth < 5;
    current = (current as Thrown).cause, depth += 1
  ) {
    const { name, code } = current as Thrown;

    if (current === reason || name === "AbortError" || code === "ECONNRESET") {
      return true;
    }
  }

  return error === reason;
}

/**
 * Whether `error` is the abort of a request whose client went away, which a
 * server drops without logging or answering: the client is gone, so nobody
 * is left to tell. Only the abort itself counts: the request signal's own
 * reason, or a request body that failed because the connection closed (a
 * Node `ECONNRESET`, a Bun `AbortError`), directly or as the cause of the
 * error that reading it threw. A real error thrown after the client left is
 * still reported.
 *
 * @param request - The request being answered, or `undefined` when it could
 *   not be read.
 * @param error - What the request's steps threw.
 */
export default function isClientAbort(
  request: Request | undefined,
  error: unknown,
): boolean {
  return (
    request?.signal.aborted === true &&
    isStreamAbort(error, request.signal.reason)
  );
}
