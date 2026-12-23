import type { QueryBarOption } from "../clauses/index.js";
import isSelectable from "./isSelectable.js";

/**
 * The option a list key moves the highlight to, or null where none can be
 * chosen: from none, it enters the list at the end it comes from; and over an
 * option the clause holds already, it goes on to the next one that way. A
 * move that goes round continues past an end from the other one. Another
 * stops at the end, and turns back where it cannot stop there. Pure.
 *
 * @param options - The options listed.
 * @param highlighted - The option highlighted, by id, or null.
 * @param offset - How many options to move by, negative for up.
 * @param isRound - Whether the move goes round the ends.
 * @returns The option's id, or null.
 */
export default function moveHighlight(
  options: readonly QueryBarOption[],
  highlighted: string | null,
  offset: number,
  isRound: boolean,
): string | null {
  const isUp = offset < 0;
  // Read the way the move goes, so that it is always forward.
  const inOrder = isUp ? [...options].reverse() : options;
  const last = inOrder.length - 1;
  const at = inOrder.findIndex(({ id }) => id === highlighted);
  const to = at + Math.abs(offset);
  const start = to <= last ? to : isRound ? 0 : last;
  const ahead = inOrder.slice(start);
  const before = inOrder.slice(0, start);
  const rest = isRound ? before : before.reverse();
  return [...ahead, ...rest].find(isSelectable)?.id ?? null;
}
