import type { TimelineReach } from "../types.js";

/**
 * Whether to hold the reach the rows said while they answered the query: a
 * grown window loading answers nothing yet, and the strip asking for it must
 * not vanish, with the focus on its command, until it does.
 *
 * @param held - The reach held.
 * @param next - The reach the rows say now.
 * @returns True to keep `held`.
 */
export default function isReachHeld(
  held: TimelineReach,
  next: TimelineReach,
): boolean {
  return (
    !next.current ||
    (held.current &&
      held.more === next.more &&
      held.total.kind === next.total.kind &&
      (held.total.kind === "unknown" ||
        (next.total.kind !== "unknown" &&
          held.total.value === next.total.value)))
  );
}
