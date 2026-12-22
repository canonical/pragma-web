import computeStripRoom from "./computeStripRoom.js";
import { HEADING_HEIGHT } from "./constants.js";

/**
 * Where a height on screen lands after a zoom. Tasks scale with the zoom,
 * while a strip never gets shorter than its heading.
 */
export default function rescale(
  offset: number,
  strips: readonly number[],
  from: number,
  to: number,
) {
  const measureStrip = (zoom: number) =>
    (HEADING_HEIGHT + computeStripRoom(zoom)) * zoom;
  let passed = 0;
  strips.forEach((top, index) => {
    const start =
      (top - index * HEADING_HEIGHT) * from + index * measureStrip(from);
    passed += Math.max(0, Math.min(1, (offset - start) / measureStrip(from)));
  });
  return (
    ((offset - passed * measureStrip(from)) / from) * to +
    passed * measureStrip(to)
  );
}
