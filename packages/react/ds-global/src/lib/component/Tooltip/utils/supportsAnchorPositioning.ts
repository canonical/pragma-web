/**
 * Whether the browser can tether a tooltip with CSS alone: anchor positioning
 * with scoped anchor names, at the level that anchored container queries
 * mark. Browsers below it restart the open transition of a tooltip in a
 * fallback position, so it never shows. The stylesheet applies its anchored
 * placement under the same condition.
 * @note Impure: reads the browser's CSS support.
 */
const supportsAnchorPositioning = (): boolean =>
  typeof globalThis.CSS?.supports === "function" &&
  CSS.supports("container-type", "anchored") &&
  CSS.supports("anchor-scope", "all");

export default supportsAnchorPositioning;
