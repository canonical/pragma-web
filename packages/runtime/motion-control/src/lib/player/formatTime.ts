import type { TimeMode } from "./types.js";

/**
 * Writes a moment of a scene as seconds, in one of three readings.
 *
 * @param mode - `elapsed`: how far in. `total`: how long the scene is. `remaining`: how much is left, with a
 * minus sign before it.
 * @param elapsed - The moment, in milliseconds from the start.
 * @param total - How long the scene lasts, in milliseconds.
 * @returns The time with one decimal, such as `2.4 s`, `4.2 s` or `−1.8 s`.
 */
export default function formatTime(
  mode: TimeMode,
  elapsed: number,
  total: number,
): string {
  const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
  if (mode === "total") return seconds(total);
  if (mode === "remaining") return `−${seconds(Math.max(0, total - elapsed))}`;
  return seconds(Math.min(elapsed, total));
}
