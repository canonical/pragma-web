import type { WindowFitmentDirection } from "../types.js";

/**
 * The side of the popup that carries the fake margin: the side facing the
 * target, so the gap between them stays hoverable.
 * @param positionName The side of the target the popup is placed on.
 * @returns The CSS margin property for that side.
 */
export default function getFakeMarginProperty(
  positionName: WindowFitmentDirection | undefined,
): string {
  switch (positionName) {
    case "top":
      return "margin-bottom";
    case "left":
      return "margin-right";
    case "right":
      return "margin-left";
    default:
      return "margin-top";
  }
}
