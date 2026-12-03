import type { FitmentBounds, RelativePosition } from "../types.js";

/**
 * Check if the popup fits within the bounds.
 * @param candidatePosition The absolute position of the popup
 * @param popupRect The bounding client rect of the popup element.
 * @param bounds The usable bounds of the window.
 * @returns Whether the popup fits within the window.
 */
export default function fitsInWindow(
  candidatePosition: RelativePosition,
  popupRect: DOMRect,
  bounds: FitmentBounds,
): boolean {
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
}
