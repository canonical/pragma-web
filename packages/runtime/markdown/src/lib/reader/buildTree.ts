import type { Token } from "markdown-it";
import type { MarkdownError } from "../readMarkdown/types.js";
import { FOOTNOTE_CLOSE, FOOTNOTE_OPEN } from "./addFootnoteSyntax.js";
import buildBlocks from "./buildBlocks.js";
import buildFootnotes from "./buildFootnotes.js";
import { createText } from "./createNodes.js";
import foldTags from "./foldTags.js";
import joinNodes from "./joinNodes.js";
import readToken from "./readToken.js";
import type {
  BuildContext,
  BuildNode,
  FootnoteState,
  Locator,
  Point,
} from "./types.js";

/**
 * Find every footnote definition's closing token, and the first definition
 * of each label, in one pass: the first definition of a label is its note,
 * wherever it stands.
 */
function findFootnotes(tokens: readonly Token[]): FootnoteState {
  const state: FootnoteState = {
    definitions: new Map(),
    closes: new Map(),
    order: [],
    indexes: new Map(),
    counts: new Map(),
  };
  const open: number[] = [];
  tokens.forEach((token, index) => {
    if (token.type === FOOTNOTE_OPEN) {
      open.push(index);
    } else if (token.type === FOOTNOTE_CLOSE) {
      const start = open.pop() as number;
      state.closes.set(start, index);
      const label = (readToken(tokens, start).meta as { label: string }).label;
      if (!state.definitions.has(label)) {
        state.definitions.set(label, { open: start, close: index });
      }
    }
  });
  return state;
}

/**
 * Build the HTML syntax tree of a text from markdown-it's tokens, with the
 * elements, properties and whitespace Markdown renderers produce, raw HTML
 * as raw nodes, tags as elements, and the footnotes section at the end.
 * Returns the tree's children and the problems found in tags. A text
 * nesting deeper than `maxDepth` throws `TooDeep`.
 */
export default function buildTree(
  tokens: readonly Token[],
  options: {
    readonly locator: Locator;
    readonly tags: ReadonlySet<string> | undefined;
    readonly maxDepth: number;
    readonly unescape: (value: string) => string;
    readonly idPrefix: string;
    readonly addedLineEnding: boolean;
  },
): {
  children: BuildNode[];
  errors: MarkdownError[];
  tagPoints: WeakMap<object, Point>;
} {
  const context: BuildContext = {
    ...options,
    tagPoints: new WeakMap(),
    tokens,
    errors: [],
    footnotes: findFootnotes(tokens),
  };
  const [blocks] = buildBlocks(0, undefined, context);
  const body = joinNodes(
    context.tags === undefined
      ? blocks
      : foldTags(blocks, "the document", context),
    false,
  );
  const footnotes = buildFootnotes(context);
  if (footnotes !== undefined) {
    body.push(createText("\n"), footnotes);
  }
  return {
    children: body,
    errors: context.errors,
    tagPoints: context.tagPoints,
  };
}
