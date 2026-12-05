import type { Root } from "hast";
import { visit } from "unist-util-visit";
import { readHast } from "../pipeline/index.js";
import { isTagName } from "../tags/index.js";
import { sanitizeUrlProperties } from "../urls/index.js";
import toMarkdownError from "./toMarkdownError.js";
import type {
  MarkdownError,
  ReadMarkdownOptions,
  ReadMarkdownResult,
} from "./types.js";

/** Show raw HTML as text, and empty unsafe URLs, in place. */
function finishTree(tree: Root): Root {
  visit(tree, (node, index, parent) => {
    if (node.type === "raw" && parent && index !== undefined) {
      parent.children[index] = { type: "text", value: node.value };
      return;
    }
    if (node.type === "element") {
      node.properties = sanitizeUrlProperties(node.tagName, node.properties);
    }
  });
  return tree;
}

/**
 * Read a Markdown document into the HTML syntax tree a drawer draws, such as
 * `MarkdownTree` in `@canonical/markdown-react`, without any framework.
 *
 * The document is parsed as GitHub-flavoured Markdown with admonitions, its
 * headings get `user-content-` ids, and it is sanitised unless `sanitize` is
 * `false`. Raw HTML becomes literal text when not sanitised, and links and
 * image sources with an unsafe protocol are emptied either way. The tree is
 * plain data: read a document once, when it is saved, and draw the stored
 * tree, which needs no parser.
 *
 * With `tags`, the text may also use those tags, `<Callout title="Note">`,
 * with quoted string attributes. A text with any problem in its tags (a tag
 * not in `tags`, a lower-case HTML tag, a brace value, a spread, an
 * event-handler attribute, a tag that does not close) is read again as plain
 * Markdown, where it reads as the same text, and its problems are returned in
 * `errors`.
 *
 * Reading is synchronous.
 *
 * `import { readMarkdown } from "@canonical/markdown-core";`
 */
export default function readMarkdown(
  source: string,
  { sanitize = true, tags = [] }: ReadMarkdownOptions = {},
): ReadMarkdownResult {
  const allowed = new Set(tags.filter(isTagName));
  if (allowed.size === 0) {
    return { tree: finishTree(readHast(source, { sanitize })), errors: [] };
  }
  const errors: MarkdownError[] = [];
  let tree: Root | undefined;
  try {
    tree = readHast(source, { sanitize, tags: allowed, errors });
  } catch (thrown) {
    errors.push(toMarkdownError(thrown));
  }
  if (tree === undefined || errors.length > 0) {
    tree = readHast(source, { sanitize });
  }
  return { tree: finishTree(tree), errors };
}
