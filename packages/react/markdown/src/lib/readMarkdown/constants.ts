import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import {
  rehypePreset,
  remarkPreset,
  sanitizedRehypePreset,
} from "../presets/index.js";

/**
 * Raw HTML is carried into the HTML syntax tree as `raw` nodes, so the
 * sanitiser can remove it, or, unsanitised, so it can be shown as literal
 * text. It is never parsed into elements.
 */
const REMARK_REHYPE_OPTIONS = { allowDangerousHtml: true } as const;

/**
 * The pipeline `readMarkdown` runs when sanitising, from Markdown source to a
 * sanitised HTML syntax tree. Every plugin in it is synchronous.
 */
export const SANITIZED_PROCESSOR = unified()
  .use(remarkParse)
  .use([...remarkPreset])
  .use(remarkRehype, REMARK_REHYPE_OPTIONS)
  .use([...sanitizedRehypePreset])
  .freeze();

/**
 * The pipeline `readMarkdown` runs with `sanitize: false`: the same as
 * `SANITIZED_PROCESSOR`, without the sanitiser.
 */
export const UNSANITIZED_PROCESSOR = unified()
  .use(remarkParse)
  .use([...remarkPreset])
  .use(remarkRehype, REMARK_REHYPE_OPTIONS)
  .use([...rehypePreset])
  .freeze();
