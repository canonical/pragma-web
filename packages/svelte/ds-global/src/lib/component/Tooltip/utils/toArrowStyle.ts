import type { ArrowOffset } from "../../../hooks/index.js";

/**
 * Writes the arrow offset as the declaration that shifts the arrow along the
 * tooltip's edge, so it points at the target centre.
 * @param offset The arrow offset, if the fitment has resolved one.
 * @returns The declaration, or `undefined` without an offset.
 * @note Pure.
 */
export default function toArrowStyle(offset?: ArrowOffset): string | undefined {
  if (!offset) return undefined;
  const property =
    offset.axis === "x"
      ? "--tooltip-arrow-offset-left"
      : "--tooltip-arrow-offset-top";
  return `${property}: ${offset.offset}px`;
}
