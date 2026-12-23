import type { QueryBarOption } from "../clauses/index.js";

/**
 * Whether an option can be chosen: it is not disabled, and the clause does
 * not hold it already. Pure.
 *
 * @param option - The option.
 * @returns True when choosing it would write something.
 */
export default function isSelectable({
  current,
  disabled,
}: QueryBarOption): boolean {
  return current !== true && disabled !== true;
}
