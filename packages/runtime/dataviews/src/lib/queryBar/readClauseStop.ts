import readStopItem from "./readStopItem.js";
import type { QueryBarClause } from "./types.js";

/**
 * The control that takes a chip's place in the tab order: its entry while
 * one is open, a refused chip's remove control, and its first part
 * otherwise. Pure.
 *
 * @param clause - The chip.
 * @returns The control's id.
 */
export default function readClauseStop(clause: QueryBarClause): string {
  const { id, entry, parts } = clause;
  if (entry !== null) return entry.id;
  const item = readStopItem(clause);
  return (item === id ? parts.at(0)?.id : undefined) ?? item;
}
