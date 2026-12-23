import type { QueryBarOption } from "../clauses/index.js";
import isSelectable from "./isSelectable.js";

/**
 * The option a list key moves the highlight to, or null where none can be
 * chosen: from none, the first or the last; past an end, the other end; and
 * over an option the clause holds already, on to the next one that way. Pure.
 *
 * @param options - The options listed.
 * @param highlighted - The option highlighted, by id, or null.
 * @param offset - How many options to move by, negative for up.
 * @returns The option's id, or null.
 */
export default function moveHighlight(
  options: readonly QueryBarOption[],
  highlighted: string | null,
  offset: number,
): string | null {
  const last = options.length - 1;
  const step = offset < 0 ? -1 : 1;
  const at = options.findIndex(({ id }) => id === highlighted);
  const to = at === -1 && step === -1 ? last + 1 + offset : at + offset;
  const start = to < 0 ? last : to > last ? 0 : to;
  // From where the key lands, each option once, wrapping at the end.
  const inOrder = [...options.slice(start), ...options.slice(0, start)];
  const [first, ...others] = inOrder;
  const ahead =
    step === 1 || first === undefined ? inOrder : [first, ...others.reverse()];
  return ahead.find(isSelectable)?.id ?? null;
}
