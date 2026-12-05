import type { Root } from "hast";
import { visit } from "unist-util-visit";
import {
  DEFAULT_MAX_DEPTH,
  DEFAULT_MAX_LENGTH,
  isLimitExceeded,
} from "../limits/index.js";
import { readHast } from "../pipeline/index.js";
import { isTagName } from "../tags/index.js";
import { sanitizeUrlProperties } from "../urls/index.js";
import toMarkdownError from "./toMarkdownError.js";
import type {
  MarkdownError,
  ReadMarkdownOptions,
  ReadMarkdownResult,
} from "./types.js";

/**
 * Show raw HTML as text, empty unsafe URLs and drop source positions, in
 * place. Positions would only make a stored tree larger: errors carry their
 * own.
 */
function finishTree(tree: Root): Root {
  visit(tree, (node, index, parent) => {
    delete node.position;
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

/** The result for a text refused for going past a limit: an empty tree. */
function refuse(error: MarkdownError): ReadMarkdownResult {
  return { tree: { type: "root", children: [] }, errors: [error] };
}

/** Read a text within the limits, falling back to plain Markdown. */
function readWithin(
  source: string,
  {
    sanitize,
    tags,
    maxDepth,
  }: { sanitize: boolean; tags: readonly string[]; maxDepth: number },
): ReadMarkdownResult {
  const allowed = new Set(tags.filter(isTagName));
  if (allowed.size === 0) {
    return {
      tree: finishTree(readHast(source, { sanitize, maxDepth })),
      errors: [],
    };
  }
  const errors: MarkdownError[] = [];
  let tree: Root | undefined;
  try {
    tree = readHast(source, { sanitize, tags: allowed, errors, maxDepth });
  } catch (thrown) {
    errors.push(toMarkdownError(thrown));
  }
  if (tree === undefined || errors.length > 0) {
    tree = readHast(source, { sanitize, maxDepth });
  }
  return { tree: finishTree(tree), errors };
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
 * A text longer than `maxLength` or nesting deeper than `maxDepth` is
 * refused: the tree is empty, and the one error says which limit. Neither
 * limit bounds the time every text can take, since some short texts are slow
 * to parse: read a user's text when it is saved, where it can be stopped,
 * and never while answering a request.
 *
 * Reading is synchronous.
 *
 * `import { readMarkdown } from "@canonical/markdown-core";`
 */
export default function readMarkdown(
  source: string,
  {
    sanitize = true,
    tags = [],
    maxLength = DEFAULT_MAX_LENGTH,
    maxDepth = DEFAULT_MAX_DEPTH,
  }: ReadMarkdownOptions = {},
): ReadMarkdownResult {
  if (source.length > maxLength) {
    return refuse({
      line: 1,
      column: 1,
      message: `The text is ${source.length} characters long, over the limit of ${maxLength}`,
    });
  }
  try {
    return readWithin(source, { sanitize, tags, maxDepth });
  } catch (thrown) {
    /* v8 ignore start -- only a fault in a dependency is not a limit */
    if (isLimitExceeded(thrown)) {
      return refuse(thrown.error);
    }
    throw thrown;
    /* v8 ignore stop */
  }
}
