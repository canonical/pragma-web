/** The gap between a tooltip and what it describes, in pixels. */
const DISTANCE = 16;

/** How near the window's edge a tooltip may come, in pixels. */
const GUTTER = 24;

/** Where an open tooltip stands, in the window. */
export type TooltipPlacement = {
  readonly side: "top" | "bottom";
  readonly top: number;
  readonly left: number;
  /** How far its arrow stands from its middle, to point at the target. */
  readonly arrow: number;
};

/** A box in the window, as an element measures its own. */
type Box = Pick<DOMRect, "top" | "bottom" | "left" | "width" | "height">;

/**
 * Place a tooltip above its target where it fits, else below, and never
 * past the gutter at either side of the window.
 *
 * @param target - The box of what the tooltip describes.
 * @param tooltip - The tooltip's own box, wherever it stands.
 * @param windowWidth - The width of the window.
 * @returns The side, the corner, and the arrow's offset.
 */
export default function placeTooltip(
  target: Box,
  tooltip: Box,
  windowWidth: number,
): TooltipPlacement {
  const above = target.top - tooltip.height - DISTANCE;
  const side = above >= GUTTER ? "top" : "bottom";
  const middle = target.left + target.width / 2;
  const widest = Math.max(GUTTER, windowWidth - GUTTER - tooltip.width);
  const left = Math.min(Math.max(GUTTER, middle - tooltip.width / 2), widest);
  return {
    side,
    top: side === "top" ? above : target.bottom + DISTANCE,
    left,
    arrow: middle - (left + tooltip.width / 2),
  };
}
