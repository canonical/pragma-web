import type { Root } from "hast";
import { visit } from "unist-util-visit";
import { DEFAULT_LIMITS, isLimitExceeded } from "../limits/index.js";
import { readHast } from "../pipeline/index.js";
import { scanText } from "../prescan/index.js";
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
      node.properties = sanitizeUrlProperties(node.properties);
    }
  });
  return tree;
}

/**
 * The result for a text refused for going past a limit: the text as it was
 * written, in one paragraph of plain text. Reading it as plain Markdown
 * instead would run into the same slow or deep structure.
 */
function refuse(source: string, error: MarkdownError): ReadMarkdownResult {
  return {
    tree: {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: [{ type: "text", value: source }],
        },
      ],
    },
    errors: [error],
  };
}

/** Read a text within the limits, falling back to plain Markdown. */
function readWithin(
  source: string,
  {
    sanitize,
    allowed,
    maxDepth,
  }: { sanitize: boolean; allowed: ReadonlySet<string>; maxDepth: number },
): ReadMarkdownResult {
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
 * not in `tags`, a lower-case HTML tag, a brace value, a spread, a tag that
 * does not close, or an attribute `findTagAttributeProblem` refuses: a name
 * that is refused or misspelled, a value starting with a dangerous scheme, a
 * URL attribute with an unsafe URL) is read again as plain Markdown, where it
 * reads as the same text, and its problems are returned in `errors`. No
 * attribute of a tag is ever emptied or dropped silently.
 *
 * Before parsing, a linear scan refuses a text past any of `limits` (see
 * `MarkdownLimits`): too long, or holding a structure known to make the
 * parser slow. After parsing, a text nesting deeper than `limits.maxDepth` is
 * refused. A refused text's tree is the text as written, in one paragraph of
 * plain text, and the one error says which limit, where. The scan covers
 * known slow patterns and is not a proof: read a user's text when it is
 * saved, under a time limit, and never while answering a request.
 *
 * Reading is synchronous.
 *
 * `import { readMarkdown } from "@canonical/markdown-core";`
 */
export default function readMarkdown(
  source: string,
  { sanitize = true, tags = [], limits = {} }: ReadMarkdownOptions = {},
): ReadMarkdownResult {
  const bounds = { ...DEFAULT_LIMITS, ...limits };
  const allowed = new Set(tags.filter(isTagName));
  const refusal = scanText(source, bounds, { tags: allowed.size > 0 });
  if (refusal !== undefined) {
    return refuse(source, refusal);
  }
  try {
    return readWithin(source, { sanitize, allowed, maxDepth: bounds.maxDepth });
  } catch (thrown) {
    /* v8 ignore start -- only a fault in a dependency is not a limit */
    if (isLimitExceeded(thrown)) {
      return refuse(source, thrown.error);
    }
    throw thrown;
    /* v8 ignore stop */
  }
}
