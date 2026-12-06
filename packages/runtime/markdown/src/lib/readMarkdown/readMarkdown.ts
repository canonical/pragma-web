import { guardTreeWith } from "../guardTree/guardTree.js";
import addHeadingIds from "../headings/addHeadingIds.js";
import toIdPrefix from "../headings/toIdPrefix.js";
import { DEFAULT_LIMITS } from "../limits/index.js";
import { finishTree, isTooDeep, readTree } from "../reader/index.js";
import type { BuildNode } from "../reader/types.js";
import { isTagName, listTagNames } from "../tags/index.js";
import type { MarkdownRoot } from "../tree/types.js";
import { toLinkSchemes } from "../urls/index.js";
import type {
  MarkdownError,
  ReadMarkdownOptions,
  ReadMarkdownResult,
} from "./types.js";

/** How each tag kind is named in an error. */
const KIND_NAMES: Readonly<Record<string, string>> = {
  block: "a block",
  inline: "an inline",
  interactive: "an interactive",
};

/**
 * The result for a text refused for going past a limit: the text as it was
 * written, in one paragraph of plain text.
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

/**
 * Read a text with the tags it may use, falling back to plain Markdown
 * when its tags have any problem.
 */
function readWithTags(
  source: string,
  allowed: ReadonlySet<string>,
  options: { readonly maxDepth: number; readonly idPrefix: string },
): ReturnType<typeof readTree> {
  if (allowed.size === 0) {
    return readTree(source, { ...options, tags: undefined });
  }
  const read = readTree(source, { ...options, tags: allowed });
  if (read.errors.length === 0) {
    return read;
  }
  return {
    ...readTree(source, { ...options, tags: undefined }),
    errors: read.errors,
  };
}

/**
 * Read a Markdown document into the HTML syntax tree a drawer draws, such as
 * `MarkdownTree` in `@canonical/markdown-react`, without any framework.
 *
 * The document is read as GitHub-flavoured Markdown with admonitions by
 * markdown-it and the reader's own rules, its headings get `user-content-`
 * ids, and only the elements and properties Markdown produces are built.
 * Raw HTML never becomes elements: sanitised, it is removed; unsanitised
 * (`sanitize: false`), it is kept as text. Links and image sources with an
 * unsafe protocol lose it either way, and a link keeps its text. The tree is plain data: read a
 * document once, when it is saved, and draw the stored tree, which needs no
 * parser.
 *
 * With `tags`, the text may also use those tags, `<Callout title="Note">`,
 * with quoted string attributes. A text with any problem in its tags (a tag
 * not in `tags`, a lower-case HTML tag, a brace value, a spread, a tag that
 * does not close, or an attribute `findTagAttributeProblem` refuses) is read
 * again as plain Markdown, where it reads as the same text, and its problems
 * are returned in `errors`. No attribute of a tag is ever emptied or dropped
 * silently.
 *
 * A text longer than `limits.maxLength` is refused before it is parsed, and
 * one nesting deeper than `limits.maxDepth` once it is read. A refused
 * text's tree is the text as written, in one paragraph of plain text, and
 * the one error says which limit, where. Reading takes time about linear in
 * the text's length on every input measured; still read a user's text when
 * it is saved, or in a worker that can be stopped.
 *
 * Every id the tree holds starts with `idPrefix`, and so does every
 * reference to one (a footnote's link, its `aria-describedby`), so two
 * texts drawn on one page, read with different prefixes, share no id.
 *
 * Reading is synchronous.
 *
 * `import { readMarkdown } from "@canonical/markdown-core";`
 */
export default function readMarkdown(
  input: string,
  {
    sanitize = true,
    tags = [],
    limits = {},
    idPrefix: givenPrefix,
    linkSchemes,
    tagKinds,
  }: ReadMarkdownOptions = {},
): ReadMarkdownResult {
  const idPrefix = toIdPrefix(givenPrefix);
  const schemes = toLinkSchemes(linkSchemes);
  const { maxLength, maxDepth } = { ...DEFAULT_LIMITS, ...limits };
  const source = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  if (source.length > maxLength) {
    return refuse(source, {
      line: 1,
      column: 1,
      message: `The text is too long: ${source.length} characters (the limit is ${maxLength})`,
    });
  }
  const tooDeep = (line: number, column: number) =>
    refuse(source, {
      line,
      column,
      message: `The text nests too deep (the limit is ${maxDepth} levels)`,
    });
  let read: ReturnType<typeof readTree>;
  try {
    read = readWithTags(source, new Set(listTagNames(tags).filter(isTagName)), {
      maxDepth,
      idPrefix,
    });
  } catch (thrown) {
    /* v8 ignore start -- only a fault in a dependency is not a limit */
    if (!isTooDeep(thrown)) {
      throw thrown;
    }
    /* v8 ignore stop */
    return tooDeep(thrown.at.line, thrown.at.column);
  }
  const finish = (children: BuildNode[]) => {
    addHeadingIds(children, idPrefix);
    return finishTree(children, { sanitize, maxDepth, linkSchemes: schemes });
  };
  const tree = finish(read.children);
  if (tree === undefined) {
    return tooDeep(1, 1);
  }
  if (tagKinds === undefined || read.errors.length > 0) {
    return { tree, errors: read.errors };
  }
  // A tag out of place for its declared kind is an error, as any problem
  // in a tag is: the text is then read as plain Markdown.
  const misplaced: MarkdownError[] = [];
  guardTreeWith(
    tree,
    {
      tagNames: tags,
      tagKinds,
      idPrefix,
      linkSchemes,
      maxDepth: Number.POSITIVE_INFINITY,
      maxNodes: Number.POSITIVE_INFINITY,
    },
    (node, kind) => {
      const tagName = (node as { tagName: string }).tagName;
      misplaced.push({
        ...(read.tagPoints.get(node) as { line: number; column: number }),
        message: `\`<${tagName}>\` is ${KIND_NAMES[kind]} tag, which may not sit here`,
      });
    },
  );
  if (misplaced.length === 0) {
    return { tree, errors: read.errors };
  }
  const plain = finish(
    readTree(source, { maxDepth, idPrefix, tags: undefined }).children,
  );
  // The plain reading nests no deeper than the reading with tags did.
  return { tree: plain as MarkdownRoot, errors: misplaced };
}
