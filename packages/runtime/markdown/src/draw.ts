/**
 * @canonical/markdown-core/draw — what a drawer needs to draw a tree read by
 * `readMarkdown`: the rules it applies to the tree before drawing, the
 * properties each HTML element may carry, and the admonition kinds its
 * elements present. No Markdown parser is in its module
 * graph.
 *
 * @packageDocumentation
 */

export { ADMONITION_KINDS } from "./lib/admonitions/constants.js";
export { default as isAdmonitionKind } from "./lib/admonitions/isAdmonitionKind.js";
export type { AdmonitionKind } from "./lib/admonitions/types.js";
export { ELEMENT_PROPERTIES } from "./lib/elements/constants.js";
export type * from "./lib/elements/types.js";
export * from "./lib/guardTree/index.js";
export { MAX_TREE_DEPTH } from "./lib/limits/constants.js";
