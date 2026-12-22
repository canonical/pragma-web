import { HEADING_HEIGHT } from "./constants.js";

/**
 * Headings keep their size at every zoom, so below 100% each strip needs more
 * room than the scaled diagram leaves it. This is the extra room per strip,
 * in the diagram's own pixels. The stylesheet states the same rule as --room.
 */
export default function computeStripRoom(zoom: number) {
  return Math.max(0, HEADING_HEIGHT / zoom - HEADING_HEIGHT);
}
