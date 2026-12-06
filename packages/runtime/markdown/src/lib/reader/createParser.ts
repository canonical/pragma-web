import MarkdownItConstructor, { type MarkdownIt } from "markdown-it";
import addFootnoteSyntax from "./addFootnoteSyntax.js";
import addSingleTildes from "./addSingleTildes.js";
import addTagSyntax from "./addTagSyntax.js";
import addTaskSyntax from "./addTaskSyntax.js";
import addTildeRuns from "./addTildeRuns.js";
import correctBlockRules from "./correctBlockRules.js";

/**
 * Create the parser the reader runs: markdown-it for CommonMark, with its
 * tables and strikethrough, with single tildes, GFM footnotes and task list items of
 * the reader's own; with tags when `tags` is `true`.
 *
 * Raw HTML is recognised, so it is read where CommonMark says it is, and
 * the reader then removes it or shows it as text. Link URLs reach the
 * reader as written: markdown-it's own URL check would show a refused link
 * as Markdown source, and its normaliser would rewrite host names, so the
 * reader's URL rules decide instead. Literal autolinks are found by the
 * reader, so markdown-it's own are left off. Four block rules are
 * corrected where markdown-it reads otherwise than the specifications
 * (`correctBlockRules`).
 */
export default function createParser({
  tags,
  maxNesting,
}: {
  readonly tags: boolean;
  readonly maxNesting: number;
}): MarkdownIt {
  const parser = new MarkdownItConstructor({
    html: true,
    linkify: false,
    typographer: false,
    maxNesting,
  });
  parser.validateLink = () => true;
  parser.normalizeLink = (url) => url;
  parser.normalizeLinkText = (text) => text;
  parser.use(correctBlockRules);
  parser.use(addFootnoteSyntax);
  parser.use(addTaskSyntax);
  parser.use(addTildeRuns);
  parser.use(addSingleTildes);
  if (tags) {
    parser.use(addTagSyntax);
  }
  return parser;
}
