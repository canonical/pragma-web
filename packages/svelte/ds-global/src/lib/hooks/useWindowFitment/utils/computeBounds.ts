import type { FitmentBounds } from "../types.js";

/**
 * The bounds of the window, inset by a CSS padding-like `gutter` string
 * (e.g. '10px', '10px 20px', '10px 20px 30px 40px'), each value in pixels.
 * @param gutter The gutter around the viewport.
 * @param windowWidth The window width.
 * @param windowHeight The window height.
 * @returns The usable bounds, relative to the viewport.
 */
export default function computeBounds(
  gutter: string,
  windowWidth: number,
  windowHeight: number,
): FitmentBounds {
  const gutterValues = gutter.split(" ").map((val) => Number.parseInt(val, 10));
  const topGutter = gutterValues[0] || 0;
  const rightGutter = gutterValues[1] || gutterValues[0] || 0;
  const bottomGutter = gutterValues[2] || gutterValues[0] || 0;
  const leftGutter = gutterValues[3] || gutterValues[1] || gutterValues[0] || 0;

  return {
    top: topGutter,
    left: leftGutter,
    right: windowWidth - rightGutter,
    bottom: windowHeight - bottomGutter,
  };
}
