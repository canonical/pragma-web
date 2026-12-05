import type {
  WindowFitmentPlacement,
  WindowFitmentSide,
} from "../../../hooks/index.js";
import { DEFAULT_PREFERRED_DIRECTIONS } from "../../../hooks/useWindowFitment/useWindowFitment.svelte.js";
import { normalizePlacement } from "../../../hooks/useWindowFitment/utils/index.js";
import type { AnchorPlacement } from "../types.js";

/**
 * Translates the preferred placements of a tooltip into its CSS anchor
 * placement: the first side, which the tooltip takes as a class, and the
 * other sides in order, as the `@position-try` rules its stylesheet defines.
 * @param preferredDirections The placements to try, in order.
 * @returns The side, the fallback list and whether every placement is centred.
 * @note Pure.
 */
export default function toAnchorPlacement(
  preferredDirections: readonly (
    | WindowFitmentSide
    | WindowFitmentPlacement
  )[] = DEFAULT_PREFERRED_DIRECTIONS,
): AnchorPlacement {
  const placements = preferredDirections.map(normalizePlacement);
  const [side = "block-start", ...others] = new Set(
    placements.map((placement) => placement.side),
  );
  return {
    side,
    fallbacks:
      others.map((other) => `--tooltip-placement-${other}`).join(", ") ||
      "none",
    centred: placements.every((placement) => placement.align === "center"),
  };
}
