import type {
  RelativePosition,
  WindowFitmentAlign,
  WindowFitmentDirection,
} from "../types.js";

/**
 * Calculate the relative position of the popup when oriented in a given direction.
 * @param direction The side of the target element to position the popup on.
 * @param align Where the popup sits along that side's cross-axis.
 * @param targetRect The bounding client rect of the target element.
 * @param popupRect The bounding client rect of the popup element.
 * @param distance The distance, in pixels, between the target and the popup.
 * @returns The calculated relative position of the popup.
 */
export default function calculateRelativePosition(
  direction: WindowFitmentDirection,
  align: WindowFitmentAlign,
  targetRect: DOMRect,
  popupRect: DOMRect,
  distance: number,
): RelativePosition {
  let left = 0;
  let top = 0;

  /*
    We use left and top offsets to position the popup relative to the target element.
    Then, we apply a margin on the opposite side of the popup to create a buffer zone between the target and the popup, to prevent a mouseleave event when moving from the target to the popup.
    The fake margin is already included in `targetRect` dimensions, as it is rendered hidden at least once before the popup is shown.
    In cases where `targetRect` is not included in the calculation, we add `distance` to account for the fake margin.
   */

  // Cross-axis offset along a side's cross-axis:
  //   start  → target's leading edge (offset 0)
  //   end    → target's trailing edge
  //   center → centred
  const computeCrossAxisOffset = (
    targetExtent: number,
    popupExtent: number,
  ): number => {
    switch (align) {
      case "start":
        return 0;
      case "end":
        return targetExtent - popupExtent;
      default:
        return (targetExtent - popupExtent) / 2;
    }
  };

  // horizontal offset
  switch (direction) {
    case "top":
    case "bottom":
      // horizontal is the CROSS axis here → align applies
      left = computeCrossAxisOffset(targetRect.width, popupRect.width);
      break;
    case "right":
      left = targetRect.width;
      break;
    case "left":
      left = -(popupRect.width + distance);
      break;
  }

  // vertical offset
  switch (direction) {
    case "top":
      top = -(popupRect.height + distance);
      break;
    case "bottom":
      top = targetRect.height;
      break;
    case "right":
    case "left":
      // vertical is the CROSS axis here → align applies
      top = computeCrossAxisOffset(targetRect.height, popupRect.height);
      break;
  }

  return { left, top };
}
