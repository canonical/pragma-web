import type { KeyPress } from "./types.js";

/**
 * The control a left or right arrow moves the tab stop to, or null where it
 * stays: another key, one with a modifier, as in Alt and Left to go back a
 * page, either end, or text the caret still moves in. In text that runs right
 * to left, the arrows swap. Pure.
 *
 * @param items - The controls' ids, in reading order.
 * @param active - The control that holds the stop.
 * @param key - The key press.
 * @returns The id to move to, or null.
 */
export default function moveRovingStop(
  items: readonly string[],
  active: string,
  { key, shift, modified, caret, direction }: KeyPress,
): string | null {
  if (shift || modified) return null;
  if (key !== "ArrowLeft" && key !== "ArrowRight") return null;
  // In text, the arrow moves the caret until it is at that end.
  const edge = key === "ArrowLeft" ? "start" : "end";
  if (caret !== null && caret !== "both" && caret !== edge) return null;
  const isForward = (key === "ArrowRight") === (direction !== "rtl");
  const at = items.indexOf(active) + (isForward ? 1 : -1);
  return at < 0 ? null : (items.at(at) ?? null);
}
