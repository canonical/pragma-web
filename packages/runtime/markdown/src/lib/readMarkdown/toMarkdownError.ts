import { OPENED_AT } from "./constants.js";
import type { MarkdownError } from "./types.js";

type ParserMessage = {
  readonly reason: string;
  readonly line?: number | undefined;
  readonly column?: number | undefined;
};

/** Tell whether a thrown value is a message from the Markdown parser. */
function isParserMessage(value: unknown): value is ParserMessage {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { reason?: unknown }).reason === "string"
  );
}

/**
 * Turn what the parser threw on a tag it could not read into an error at its
 * position. Anything else is rethrown: a limit the text went past, which
 * the caller handles, or a fault.
 */
export default function toMarkdownError(thrown: unknown): MarkdownError {
  if (!isParserMessage(thrown)) {
    throw thrown;
  }
  if (thrown.line !== undefined && thrown.column !== undefined) {
    return { line: thrown.line, column: thrown.column, message: thrown.reason };
  }
  // A tag left open at the end of the text is reported with no position of
  // its own; its message names where the tag opened.
  const opened = OPENED_AT.exec(thrown.reason);
  return {
    line: opened ? Number(opened[1]) : 1,
    column: opened ? Number(opened[2]) : 1,
    message: thrown.reason,
  };
}
