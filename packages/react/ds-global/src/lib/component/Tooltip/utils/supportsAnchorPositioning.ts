/**
 * Whether the browser can tether a tooltip with CSS alone: anchor positioning
 * with scoped anchor names, and anchored container queries to turn the arrow
 * to the fallback side in use. The stylesheet applies its anchored placement
 * under the same condition.
 * @note Impure: reads the browser's CSS support.
 */
const supportsAnchorPositioning = (): boolean =>
  typeof globalThis.CSS?.supports === "function" &&
  CSS.supports("container-type", "anchored") &&
  CSS.supports("anchor-scope", "all");

export default supportsAnchorPositioning;
