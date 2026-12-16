import type {
  BestPosition,
  FitmentBounds,
  PhysicalPlacement,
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
const calculateRelativePosition = (
  direction: WindowFitmentDirection,
  align: WindowFitmentAlign,
  targetRect: DOMRect,
  popupRect: DOMRect,
  distance: number,
): RelativePosition => {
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
};

/**
 * Check if the popup fits within the bounds.
 * @param candidatePosition The absolute position of the popup
 * @param popupRect The bounding client rect of the popup element.
 * @param bounds The usable bounds of the window.
 * @returns Whether the popup fits within the window.
 */
const fitsInWindow = (
  candidatePosition: RelativePosition,
  popupRect: DOMRect,
  bounds: FitmentBounds,
): boolean => {
  // Absolute position of the popup's vertices, relative to the viewport
  const vertices = {
    top: candidatePosition.top,
    right: candidatePosition.left + popupRect.width,
    bottom: candidatePosition.top + popupRect.height,
    left: candidatePosition.left,
  };

  return (
    vertices.top >= bounds.top &&
    vertices.right <= bounds.right &&
    vertices.bottom <= bounds.bottom &&
    vertices.left >= bounds.left
  );
};

/**
 * Find the best position for the popup based on the preferred directions.
 * @param targetRect The bounding client rect of the target element.
 * @param popupRect The bounding client rect of the popup element.
 * @param placements The physical placements to try, in order.
 * @param options The distance, the usable bounds, and whether to auto-fit.
 * @returns The best absolute position for the popup.
 * @throws When `placements` is empty.
 */
export default function findBestPosition(
  targetRect: DOMRect,
  popupRect: DOMRect,
  placements: PhysicalPlacement[],
  {
    distance,
    bounds,
    autoFit,
  }: { distance: number; bounds: FitmentBounds; autoFit: boolean },
): BestPosition {
  const [firstPlacement, ...otherPlacements] = placements;
  if (!firstPlacement) {
    throw new Error("Preferred directions must not be empty.");
  }

  /** Resolve one placement into a candidate position. */
  const evaluate = ({ direction, align }: PhysicalPlacement): BestPosition => {
    const relativePosition = calculateRelativePosition(
      direction,
      align,
      targetRect,
      popupRect,
      distance,
    );

    // The natural (unclamped) placement for this side.
    const naturalPosition = {
      top: targetRect.top + relativePosition.top,
      left: targetRect.left + relativePosition.left,
    };

    // Whether this side fits WITHOUT auto-fit clamping. This must be tested
    // on the natural position — testing a clamped position would always
    // report `fits: true`, so the search would keep the first placement and
    // never flip to a side that actually has room.
    if (fitsInWindow(naturalPosition, popupRect, bounds)) {
      return {
        positionName: direction,
        align,
        position: naturalPosition,
        fits: true,
        autoFitOffset: { top: 0, left: 0 },
      };
    }

    // Auto-fit produces a clamped variant (nudged back into bounds) used
    // only as the fallback when no side fits naturally.
    const absolutePosition = { ...naturalPosition };
    const autoFitOffset = { top: 0, left: 0 };
    if (autoFit) {
      if (absolutePosition.top < bounds.top) {
        autoFitOffset.top = bounds.top - absolutePosition.top;
        absolutePosition.top = bounds.top;
      } else if (absolutePosition.top + popupRect.height > bounds.bottom) {
        autoFitOffset.top =
          bounds.bottom - (absolutePosition.top + popupRect.height);
        absolutePosition.top = bounds.bottom - popupRect.height;
      }

      if (absolutePosition.left < bounds.left) {
        autoFitOffset.left = -1 * (bounds.left - absolutePosition.left);
        absolutePosition.left = bounds.left;
      } else if (absolutePosition.left + popupRect.width > bounds.right) {
        autoFitOffset.left =
          -1 * (bounds.right - (absolutePosition.left + popupRect.width));
        absolutePosition.left = bounds.right - popupRect.width;
      }
    }

    return {
      positionName: direction,
      align,
      position: absolutePosition,
      fits: false,
      autoFitOffset,
    };
  };

  /** The total distance auto-fit moved a candidate to keep it in bounds. */
  const clampCost = ({ autoFitOffset }: BestPosition): number =>
    Math.abs(autoFitOffset.top) + Math.abs(autoFitOffset.left);

  // The first side that naturally fits wins, at its exact position. Until one
  // does, keep the LEAST-clamped candidate (smallest total auto-fit offset),
  // the earlier one on a tie: the placement that overflows the viewport least
  // sits closest to its ideal spot.
  let best = evaluate(firstPlacement);
  for (const placement of otherPlacements) {
    if (best.fits) break;
    const candidate = evaluate(placement);
    if (candidate.fits || clampCost(candidate) < clampCost(best)) {
      best = candidate;
    }
  }
  return best;
}
