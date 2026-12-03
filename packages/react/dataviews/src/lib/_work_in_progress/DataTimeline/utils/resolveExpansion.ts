import { DEFAULT_EXPANSION_STEP } from "../constants.js";
import type { TimelineExpansion, TimelineExpansionState } from "../types.js";

/** Every event shown, as an expansion of `false` asks. */
const SHOW_ALL: TimelineExpansion = { method: "none" };

/**
 * Which of a page's events show while it is collapsed. `bottom` shows the
 * first `initialVisible` events and reveals downward; `middle` shows the
 * first and last halves of them and reveals the hidden middle from below;
 * `none` shows every event. Once every event on the page shows, and the
 * collection holds more, "show more" reaches past the page.
 *
 * @param count - How many events the page holds.
 * @param revealed - How many events "show more" has revealed past the first ones.
 * @param expansion - How the page collapses; `false` shows every event.
 * @param reachesPast - Whether the collection holds events past the page.
 * @returns The counts shown and hidden, and where the strip stands.
 */
export default function resolveExpansion(
  count: number,
  revealed: number,
  expansion: TimelineExpansion | false,
  reachesPast: boolean,
): TimelineExpansionState {
  const {
    method = "bottom",
    initialVisible = 8,
    step = DEFAULT_EXPANSION_STEP,
  } = expansion === false ? SHOW_ALL : expansion;
  const visible = Math.max(0, initialVisible);
  const topCount =
    method === "middle" ? Math.min(Math.ceil(visible / 2), count) : 0;
  const initialBottom =
    method === "none"
      ? count
      : method === "middle"
        ? Math.floor(visible / 2)
        : visible;
  const bottomCount = Math.min(initialBottom + revealed, count - topCount);
  const hiddenCount = count - topCount - bottomCount;
  const fetchesMore = hiddenCount === 0 && reachesPast;
  let indicatorPosition: TimelineExpansionState["indicatorPosition"] = null;
  if (hiddenCount > 0) {
    indicatorPosition = method === "middle" ? "middle" : "bottom";
  } else if (fetchesMore) {
    indicatorPosition = "bottom";
  }
  return {
    topCount,
    bottomCount,
    hiddenCount,
    indicatorPosition,
    step,
    fetchesMore,
  };
}
