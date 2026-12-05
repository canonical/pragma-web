export type { Heading, HeadingDepth } from "./headings/index.js";
export { extractHeadings } from "./headings/index.js";
export { DEFAULT_MAX_DEPTH, DEFAULT_MAX_LENGTH } from "./limits/index.js";
export {
  HEADING_ID_PREFIX,
  rehypePreset,
  remarkPreset,
} from "./presets/index.js";
export * from "./readMarkdown/index.js";
