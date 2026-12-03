import type {
  BestPosition,
  FitmentBounds,
  PhysicalPlacement,
} from "../types.js";
import calculateRelativePosition from "./calculateRelativePosition.js";
import fitsInWindow from "./fitsInWindow.js";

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
  let fallbackPosition: BestPosition | undefined;
  let fallbackScore = Number.POSITIVE_INFINITY;

  if (!placements.length) {
    throw new Error("Preferred directions must not be empty.");
  }

  for (const { direction, align } of placements) {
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
    // report `fits: true`, so the loop would return the first placement and
    // never flip to a side that actually has room.
    const naturallyFits = fitsInWindow(naturalPosition, popupRect, bounds);

    // A side that naturally fits wins immediately, at its exact position.
    if (naturallyFits) {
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

    // No side fits naturally → this placement is a fallback candidate. Keep
    // the LEAST-clamped one (smallest total auto-fit offset) rather than
    // always taking the first: the placement that overflows the viewport
    // least sits closest to its ideal spot.
    const clampCost =
      Math.abs(autoFitOffset.top) + Math.abs(autoFitOffset.left);
    if (!fallbackPosition || clampCost < fallbackScore) {
      fallbackPosition = {
        positionName: direction,
        align,
        position: absolutePosition,
        fits: false,
        autoFitOffset,
      };
      fallbackScore = clampCost;
    }
  }

  /* v8 ignore next 3 -- unreachable: `placements` is not empty, and the first placement either returns or becomes the fallback */
  if (!fallbackPosition) {
    throw new Error("No placement was evaluated.");
  }
  return fallbackPosition;
}
