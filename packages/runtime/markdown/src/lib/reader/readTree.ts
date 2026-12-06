import type { MarkdownIt } from "markdown-it";
import type { MarkdownError } from "../readMarkdown/types.js";
import buildTree from "./buildTree.js";
import createLocator from "./createLocator.js";
import createParser from "./createParser.js";
import type { BuildNode, TooDeep } from "./types.js";

/** The parsers made so far, by whether they read tags and their nesting limit. */
const parsers = new Map<string, MarkdownIt>();

/**
 * The parser for a reading, made once and kept: markdown-it's nesting
 * limit is one more than `maxDepth`, so a text it stops nesting is one the
 * reader refuses.
 *
 * @note Keeps the parsers it makes, which hold no state between texts.
 */
function getParser(tags: boolean, maxDepth: number): MarkdownIt {
  const key = `${tags}:${maxDepth}`;
  let parser = parsers.get(key);
  if (parser === undefined) {
    parser = createParser({ tags, maxNesting: maxDepth + 1 });
    parsers.set(key, parser);
  }
  return parser;
}

/** Tell whether a thrown value reports a text nesting too deep. */
export function isTooDeep(value: unknown): value is TooDeep {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { tooDeep?: unknown }).tooDeep === true
  );
}

/**
 * Read a text into the children of its tree, before it is finished, with
 * the problems found in its tags: with tags when `tags` is given. Throws
 * `TooDeep` when markup nests deeper than `maxDepth`.
 */
export default function readTree(
  source: string,
  {
    tags,
    maxDepth,
    idPrefix,
  }: {
    readonly tags: ReadonlySet<string> | undefined;
    readonly maxDepth: number;
    readonly idPrefix: string;
  },
): { children: BuildNode[]; errors: MarkdownError[] } {
  const parser = getParser(tags !== undefined, maxDepth);
  // markdown-it drops a last line that holds only spaces or tabs, with no
  // line ending after it, which an unclosed fence or HTML block holds.
  const normalized = source.replace(/\r\n?/g, "\n").replace(/\0/g, "�");
  const addedLineEnding = /(?:^|\n)[ \t]+$/.test(normalized);
  const tokens = parser.parse(
    addedLineEnding ? `${normalized}\n` : normalized,
    {},
  );
  return buildTree(tokens, {
    locator: createLocator(normalized),
    tags,
    maxDepth,
    unescape: parser.utils.unescapeAll,
    idPrefix,
    addedLineEnding,
  });
}
