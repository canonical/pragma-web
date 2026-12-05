import type { Root } from "hast";
import { visit } from "unist-util-visit";
import { sanitizeUrlProperties } from "../urls/index.js";
import { SANITIZED_PROCESSOR, UNSANITIZED_PROCESSOR } from "./constants.js";
import type { ReadMarkdownOptions, ReadMarkdownResult } from "./types.js";

/**
 * Read a Markdown document into the HTML syntax tree `MarkdownTree` draws,
 * without React.
 *
 * The document is parsed as GitHub-flavoured Markdown with admonitions, its
 * headings get `user-content-` ids, and it is sanitised unless `sanitize` is
 * `false`. Raw HTML becomes literal text when not sanitised, and links and
 * image sources with an unsafe protocol are emptied either way. The tree is
 * plain data: read a document once, when it is saved, and draw the stored
 * tree with `MarkdownTree`, which needs no parser.
 *
 * Reading is synchronous.
 *
 * `import { readMarkdown } from "@canonical/react-markdown";`
 */
export default function readMarkdown(
  source: string,
  { sanitize = true }: ReadMarkdownOptions = {},
): ReadMarkdownResult {
  const processor = sanitize ? SANITIZED_PROCESSOR : UNSANITIZED_PROCESSOR;
  const tree: Root = processor.runSync(processor.parse(source));

  visit(tree, (node, index, parent) => {
    if (node.type === "raw" && parent && index !== undefined) {
      parent.children[index] = { type: "text", value: node.value };
      return;
    }
    if (node.type === "element") {
      node.properties = sanitizeUrlProperties(node.tagName, node.properties);
    }
  });

  return { tree, errors: [] };
}
