import type { Token } from "markdown-it";

/**
 * The token at an index of markdown-it's tokens, read with `.at()`. The
 * reader only reads where markdown-it has put a token (the token after an
 * opening one, up to its closing one), so a missing one is a fault in the
 * parser, and throws rather than reading on.
 */
export default function readToken(
  tokens: readonly Token[],
  index: number,
): Token {
  const token = tokens.at(index);
  /* v8 ignore next 3 -- markdown-it closes every token it opens */
  if (token === undefined) {
    throw new Error(`markdown-it gave no token at ${index}`);
  }
  return token;
}
