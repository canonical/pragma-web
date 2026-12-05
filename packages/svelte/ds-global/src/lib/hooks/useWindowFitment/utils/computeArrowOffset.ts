import type { ArrowOffset, WindowFitmentDirection } from "../types.js";

/**
 * Compute the cross-axis displacement needed to keep an arrow pointing at the
 * target's centre for a given placement. The arrow sits at the popup edge
 * centre by default; this returns how far to shift it so it aligns with the
 * target centre, clamped to the popup's half-extent so it never leaves the edge.
 * @param direction The side of the target the popup is placed on.
 * @param targetRect The bounding client rect of the target element.
 * @param popupRect The bounding client rect of the popup element.
 * @returns The arrow axis and offset in pixels.
 */
export default function computeArrowOffset(
  direction: WindowFitmentDirection,
  targetRect: DOMRect,
  popupRect: DOMRect,
  /**
   * The authoritative popup position (top-left, viewport coordinates) as just
   * computed by fitment. The popup's live `getBoundingClientRect()` lags one
   * frame behind `bestPosition` (it still reflects the previous placement while
   * the new `left`/`top` are applied), so measuring the centre from the live
   * rect yields a stale offset and the arrow drifts off the anchor. Passing the
   * authoritative position removes that lag; the rect is still used for the
   * popup's stable width/height. Defaults to the rect's own top-left.
   */
  popupPosition: { top: number; left: number } = {
    top: popupRect.top,
    left: popupRect.left,
  },
): ArrowOffset {
  const isVerticalPlacement = direction === "top" || direction === "bottom";
  const axis = isVerticalPlacement ? "x" : "y";

  const targetCentre = isVerticalPlacement
    ? targetRect.left + targetRect.width / 2
    : targetRect.top + targetRect.height / 2;
  const popupCentre = isVerticalPlacement
    ? popupPosition.left + popupRect.width / 2
    : popupPosition.top + popupRect.height / 2;

  const halfExtent = isVerticalPlacement
    ? popupRect.width / 2
    : popupRect.height / 2;

  const rawOffset = targetCentre - popupCentre;
  const clampedOffset = Math.max(-halfExtent, Math.min(halfExtent, rawOffset));

  return { axis, offset: clampedOffset };
}
