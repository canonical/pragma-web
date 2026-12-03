import type {
  PhysicalPlacement,
  WindowFitmentAlign,
  WindowFitmentDirection,
  WindowFitmentPlacement,
} from "../types.js";

/**
 * Map a LOGICAL placement to a PHYSICAL one for a writing direction. The inline
 * axis follows `dir` (mirrors in RTL); the block axis is dir-invariant.
 *
 * `align` positions the popup along its side's CROSS axis, so whether it is
 * dir-dependent follows from the side:
 *
 * - An `inline-*` side has a block (vertical) cross-axis. `start` is the top
 *   edge in every writing direction, so align passes through UNMODIFIED.
 * - A `block-*` side has an INLINE (horizontal) cross-axis — the reading axis.
 *   There `start` means the LEADING edge: the left edge in LTR, the RIGHT edge
 *   in RTL. So `start`/`end` are mirrored here for RTL, which is what makes a
 *   leading-aligned dropdown (`MENU_ROOT_PLACEMENT`) open from the trigger's
 *   right edge in RTL instead of its left. `center` is its own mirror.
 */
export default function resolveLogicalPlacement(
  placement: WindowFitmentPlacement,
  dir: "ltr" | "rtl",
): PhysicalPlacement {
  let direction: WindowFitmentDirection;
  // Whether this side's cross-axis is the inline (reading) axis, making its
  // `start`/`end` alignment dir-dependent.
  let crossAxisIsInline: boolean;
  switch (placement.side) {
    case "inline-start":
      direction = dir === "rtl" ? "right" : "left";
      crossAxisIsInline = false;
      break;
    case "inline-end":
      direction = dir === "rtl" ? "left" : "right";
      crossAxisIsInline = false;
      break;
    case "block-start":
      direction = "top";
      crossAxisIsInline = true;
      break;
    default:
      direction = "bottom";
      crossAxisIsInline = true;
      break;
  }

  const mirrorAlign = dir === "rtl" && crossAxisIsInline;
  let align: WindowFitmentAlign = placement.align;
  if (mirrorAlign) {
    if (align === "start") align = "end";
    else if (align === "end") align = "start";
  }

  return { direction, align };
}
