/**
 * @canonical/markdown-core/draw — what a drawer needs to draw a tree read by
 * `readMarkdown`, in any framework: the guard it applies to the tree before
 * drawing, the rules the guard follows (which elements, properties and
 * placements a tree may hold), and the few drawing rules every drawer must
 * share so drawers cannot drift. No Markdown parser is in its module graph.
 *
 * @packageDocumentation
 */

export { ADMONITION_KINDS } from "./lib/admonitions/constants.js";
export { default as isAdmonitionKind } from "./lib/admonitions/isAdmonitionKind.js";
export type { AdmonitionKind } from "./lib/admonitions/types.js";
export { default as filterDrawnChildren } from "./lib/drawing/filterDrawnChildren.js";
export { default as toAttributeName } from "./lib/drawing/toAttributeName.js";
export {
  ELEMENT_CONTENT,
  ELEMENT_EXCLUSIONS,
  ELEMENT_PROPERTIES,
  TAG_KIND_ELEMENTS,
} from "./lib/elements/constants.js";
export type * from "./lib/elements/types.js";
export {
  KNOWN_ELEMENTS,
  VOID_ELEMENTS,
} from "./lib/guardTree/constants.js";
export * from "./lib/guardTree/index.js";
export { default as extractHeadings } from "./lib/headings/extractHeadings.js";
export type { Heading, HeadingDepth } from "./lib/headings/types.js";
export { MAX_TREE_DEPTH, MAX_TREE_NODES } from "./lib/limits/constants.js";
export { default as isTagName } from "./lib/tags/isTagName.js";
export type { TagKind, TagKinds, TagList } from "./lib/tags/types.js";
