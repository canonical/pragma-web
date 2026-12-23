import { createChannel, protectChannel } from "../observable/index.js";
import { PRESS_SLOP, RESIZE_STEP, WIDTH_TOLERANCE } from "./constants.js";
import type { ColumnResize, ColumnResizeConfig } from "./types.js";

/** One press on the handle, until its pointer lifts. */
type Gesture = {
  readonly x: number;
  /** The pointer position that lands on the width allowed at `x`. */
  readonly aim: (x: number) => number;
  /** Where the pointer was last. */
  latest: number;
  /** The pointer left the slop, so this is a drag however it ends. */
  hasMoved: boolean;
};

/**
 * Create the resize of one column's edge: a drag, a press then a press, or
 * the arrow keys. A press that stays within its slop previews nothing and
 * starts placing; the next one says where the column ends. The width is
 * read as each gesture needs it, since keys may move the edge meanwhile.
 *
 * @note Impure: moves the interaction, which writes the width it commits.
 *
 * @param config - The column, its interaction and how it is drawn.
 * @returns The state, and what a pointer and the keys do.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createColumnResize({
  column,
  interaction,
  read,
  onPlacing,
  requestFrame,
}: ColumnResizeConfig): ColumnResize {
  const state = createChannel<ReturnType<ColumnResize["state"]["get"]>>("idle");
  let gesture: Gesture | null = null;
  /** Calls off the preview waiting for a frame, if one waits. */
  let stopFrame: (() => void) | null = null;

  const dropFrame = (): void => {
    stopFrame?.();
    stopFrame = null;
  };
  const clamp = (width: number): number => {
    const { min, max } = read().bounds;
    return Math.min(max, Math.max(min, width));
  };
  /** Move the edge to a width, through the commands a drag uses. */
  const resizeTo = (width: number): void => {
    const current = read().width;
    const target = clamp(width);
    if (Math.abs(target - current) < WIDTH_TOLERANCE) return;
    interaction.startResize(column, 0, current);
    interaction.preview(target - current);
    interaction.commit();
  };
  /** Drop this column's own drag: another's, over the same table, goes on. */
  const abandonDrag = (): void => {
    if (gesture === null) return;
    dropFrame();
    gesture = null;
    interaction.cancel();
  };
  const cancel = (): void => {
    abandonDrag();
    state.set("idle");
  };

  return {
    state: protectChannel(state),
    pointerDown: (x) => {
      const wasPlacing = state.get() === "placing";
      // A second pointer may land before the first lifts: its drag ends here.
      cancel();
      if (wasPlacing) return;
      const { width, direction } = read();
      // Right to left, the edge moves the other way from the pointer.
      const sign = direction === "rtl" ? -1 : 1;
      gesture = {
        x,
        aim: (at) => x + clamp(width + sign * (at - x)) - width,
        latest: x,
        hasMoved: false,
      };
      interaction.startResize(column, x, width);
      state.set("dragging");
    },
    pointerMove: (x) => {
      if (gesture === null) return;
      const drag = gesture;
      drag.latest = x;
      drag.hasMoved ||= Math.abs(x - drag.x) >= PRESS_SLOP;
      if (!drag.hasMoved || stopFrame !== null) return;
      const preview = (): void => interaction.preview(drag.aim(drag.latest));
      if (requestFrame === undefined) {
        preview();
        return;
      }
      stopFrame = requestFrame(() => {
        stopFrame = null;
        preview();
      });
    },
    pointerUp: (x) => {
      if (gesture === null) return;
      const { aim, hasMoved, x: from } = gesture;
      if (!hasMoved && Math.abs(x - from) < PRESS_SLOP) {
        abandonDrag();
        state.set("placing");
        onPlacing?.();
        return;
      }
      const target = aim(x);
      if (Math.abs(target - from) < WIDTH_TOLERANCE) {
        // Back where it started, or held at a bound.
        cancel();
        return;
      }
      // What is committed is where it let go, not where a frame would draw.
      dropFrame();
      gesture = null;
      interaction.preview(target);
      interaction.commit();
      state.set("idle");
    },
    place: (width) => {
      if (state.get() !== "placing") return;
      state.set("idle");
      if (width !== null) resizeTo(width);
    },
    press: ({ key }) => {
      if (key === "Escape") {
        cancel();
        return true;
      }
      if (key !== "ArrowLeft" && key !== "ArrowRight") return false;
      const { width, direction } = read();
      // The arrow towards the trailing edge widens the column.
      const widening = direction === "rtl" ? "ArrowLeft" : "ArrowRight";
      resizeTo(width + (key === widening ? RESIZE_STEP : -RESIZE_STEP));
      return true;
    },
    cancel,
  };
}
