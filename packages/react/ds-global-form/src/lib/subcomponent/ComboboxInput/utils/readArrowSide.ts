import type { KeyboardEvent } from "react";

/**
 * Reads which way an arrow key goes in the text: Left goes to its start where
 * people read from left to right, and to its end where they read from right to
 * left.
 *
 * @returns The side, or null for any other key
 */
export default function readArrowSide(
  event: KeyboardEvent<HTMLElement>,
): "start" | "end" | null {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
    return null;
  }
  const isRightToLeft =
    getComputedStyle(event.currentTarget).direction === "rtl";
  return (event.key === "ArrowLeft") === isRightToLeft ? "end" : "start";
}
