/**
 * Read the address a story without scripts draws, from the frame's own
 * `query` parameter.
 *
 * @param fallback - The query drawn where the frame names none.
 * @returns The query, as an address spells it.
 * @note Impure: reads the frame's address.
 */
export default function readFrameQuery(fallback: string): string {
  return new URLSearchParams(window.location.search).get("query") ?? fallback;
}
