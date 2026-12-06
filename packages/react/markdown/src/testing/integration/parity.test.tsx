import { readMarkdown } from "@canonical/markdown-core";
import {
  admonitionDocument,
  CORPUS_TAGS,
  type CorpusDocument,
  duplicateHeadingsDocument,
  featureDocuments,
  footnoteDocument,
  gfmDocument,
  hostileDocuments,
  markdownDocuments,
  proseDocument,
  proseDocuments,
} from "@canonical/markdown-core/testing";
import { evaluateSync } from "@mdx-js/mdx";
import { tests as specExamples } from "commonmark-spec";
import * as runtime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { corpusComponents } from "../../../testing/corpusComponents.js";
import { Markdown } from "../../index.js";
import { MDX_PLUGINS } from "../../lib/createMdxVitePreset/constants.js";

/** Compile a text as an MDX page with the Vite preset's plugins and draw it. */
function drawMdx(source: string, format: "mdx" | "md" = "mdx"): string {
  const { default: Page } = evaluateSync(source, {
    ...runtime,
    ...MDX_PLUGINS,
    format,
  });
  // The corpus components take the props MDX passes; its map type is narrower.
  return renderToStaticMarkup(<Page components={corpusComponents as never} />);
}

/** Tell whether MDX compiles and draws a text. */
function mdxAccepts(source: string): boolean {
  try {
    drawMdx(source);
    return true;
  } catch {
    return false;
  }
}

const fixtureDocuments = [
  ["gfm", gfmDocument],
  ["admonitions", admonitionDocument],
  ["duplicate headings", duplicateHeadingsDocument],
  ["footnotes", footnoteDocument],
  ["prose", proseDocument],
].map(([id, source]) => ({ id, source }));

/**
 * The documents all three modes accept: read with tags without errors, and
 * compiled as MDX. Braces are left out: in MDX they hold an expression, which
 * runs, and in Markdown they are text, so the two cannot agree on them.
 */
const accepted = [
  ...fixtureDocuments,
  ...[...featureDocuments, ...proseDocuments].map(
    ({ id, source }: CorpusDocument) => ({ id, source }),
  ),
].filter(
  ({ source }) =>
    !/[{}]/.test(source) &&
    readMarkdown(source, { tags: CORPUS_TAGS }).errors.length === 0 &&
    mdxAccepts(source),
);

/**
 * The causes a difference between compiled MDX and `Markdown` has. Each is
 * found where the drawings differ, by comparing three of them: `Markdown`'s;
 * the same text compiled as plain Markdown (MDX's `md` format: micromark,
 * the previous reader's parser, with the preset's plugins); and the text
 * compiled as MDX. Where `Markdown` and plain Markdown differ, the cause is
 * the reading (the parsers, sanitising, single tildes); where plain
 * Markdown and MDX differ, it is the MDX language.
 */
type Cause =
  | "tags Markdown refuses, which MDX draws"
  | "unsafe URLs, which Markdown removes"
  | "single tildes, which micromark strikes through"
  | "the parsers, which read the text otherwise"
  | "indentation, which MDX does not read as code"
  | "raw HTML, which MDX draws as JSX"
  | "braces and statements, which MDX runs"
  | "other rules of the MDX language";

/** Parse drawn HTML into nodes, ignoring the whitespace between blocks. */
function parse(html: string): Node[] {
  const template = document.createElement("template");
  template.innerHTML = html;
  return significant(template.content);
}

/** The children of a node that draw something. */
function significant(node: Node): Node[] {
  return Array.from(node.childNodes).filter(
    (child) => child.nodeType !== 3 || (child.textContent ?? "").trim() !== "",
  );
}

/**
 * Find the first place where two drawings differ: a pair of nodes, either
 * missing, descending into the same element whose content differs.
 */
function findDifference(
  first: readonly Node[],
  second: readonly Node[],
): [Node | undefined, Node | undefined] | undefined {
  for (
    let index = 0;
    index < Math.max(first.length, second.length);
    index += 1
  ) {
    const a = first[index];
    const b = second[index];
    if (a !== undefined && b !== undefined && a.isEqualNode(b)) {
      continue;
    }
    if (
      a instanceof Element &&
      b instanceof Element &&
      a.localName === b.localName &&
      a.getAttribute("href") === b.getAttribute("href") &&
      a.getAttribute("src") === b.getAttribute("src")
    ) {
      return findDifference(significant(a), significant(b)) ?? [a, b];
    }
    return [a, b];
  }
  return undefined;
}

/** Name the cause of a place where `Markdown` and plain Markdown differ. */
function findReadingCause(
  ours: Node | undefined,
  theirs: Node | undefined,
): Cause {
  if (
    ours instanceof Element &&
    theirs instanceof Element &&
    ours.localName === theirs.localName
  ) {
    return "unsafe URLs, which Markdown removes";
  }
  const struck =
    theirs instanceof Element &&
    (theirs.localName === "del" || theirs.querySelector("del") !== null);
  return struck && /~/.test(ours?.textContent ?? "")
    ? "single tildes, which micromark strikes through"
    : "the parsers, which read the text otherwise";
}

/** Count the elements of each name a drawing holds. */
function countElements(html: string): Map<string, number> {
  const counts = new Map<string, number>();
  const template = document.createElement("template");
  template.innerHTML = html;
  for (const element of template.content.querySelectorAll("*")) {
    counts.set(element.localName, (counts.get(element.localName) ?? 0) + 1);
  }
  return counts;
}

/**
 * Name the cause of a place where plain Markdown and MDX differ: a code
 * block one has and the other not, or a line indented four columns, which
 * MDX ignores; text with braces or a statement, which MDX runs; an element
 * MDX draws more of, written as a lower-case tag in the text, which MDX
 * reads as JSX.
 */
function findLanguageCause(
  source: string,
  [markdownNode, mdxNode]: [Node | undefined, Node | undefined],
  markdown: string,
  mdx: string,
): Cause {
  const isPre = (node: Node | undefined) =>
    node instanceof Element &&
    (node.localName === "pre" || node.querySelector("pre") !== null);
  const text = markdownNode?.textContent ?? "";
  if (/[{}]/.test(text) || /^(?:import|export)\s/m.test(text)) {
    return "braces and statements, which MDX runs";
  }
  const markdownCounts = countElements(markdown);
  const jsx = [...countElements(mdx)].some(
    ([name, count]) =>
      count > (markdownCounts.get(name) ?? 0) &&
      new RegExp(`<${name}[\\s/>]`).test(source),
  );
  if (jsx) {
    return "raw HTML, which MDX draws as JSX";
  }
  if (isPre(markdownNode) !== isPre(mdxNode) || /^(?: {4}|\t)/m.test(source)) {
    return "indentation, which MDX does not read as code";
  }
  return "other rules of the MDX language";
}

/** Name every cause of the differences between `Markdown` and MDX for a text. */
function findCauses(source: string): Set<Cause> {
  const ours = renderToStaticMarkup(
    <Markdown source={source} components={corpusComponents} />,
  );
  const mdx = drawMdx(source);
  const causes = new Set<Cause>();
  if (
    parse(ours).length === parse(mdx).length &&
    findDifference(parse(ours), parse(mdx)) === undefined
  ) {
    return causes;
  }
  if (
    /<[A-Z]/.test(source) &&
    readMarkdown(source, { tags: CORPUS_TAGS }).errors.length > 0
  ) {
    causes.add("tags Markdown refuses, which MDX draws");
    return causes;
  }
  const markdown = drawMdx(source, "md");
  const reading = findDifference(parse(ours), parse(markdown));
  if (reading !== undefined) {
    causes.add(findReadingCause(...reading));
  }
  const language = findDifference(parse(markdown), parse(mdx));
  if (language !== undefined) {
    causes.add(findLanguageCause(source, language, markdown, mdx));
  }
  return causes;
}

describe("MDX parity", () => {
  it("differs on the CommonMark examples and the corpus only for named causes, found in the drawings", () => {
    const counts: Record<string, number> = {};
    const documents = [
      ...specExamples.map((example) => example.markdown.replace(/→/g, "\t")),
      ...[
        ...featureDocuments,
        ...proseDocuments,
        ...hostileDocuments,
        ...markdownDocuments,
      ].map((document: CorpusDocument) => document.source),
    ];
    for (const source of documents) {
      if (!mdxAccepts(source)) {
        counts["refused by MDX"] = (counts["refused by MDX"] ?? 0) + 1;
        continue;
      }
      const causes = findCauses(source);
      for (const cause of causes.size === 0 ? ["identical"] : causes) {
        counts[cause] = (counts[cause] ?? 0) + 1;
      }
    }

    expect(counts).toEqual({
      identical: 540,
      "refused by MDX": 109,
      "indentation, which MDX does not read as code": 49,
      "raw HTML, which MDX draws as JSX": 34,
      "tags Markdown refuses, which MDX draws": 31,
      "unsafe URLs, which Markdown removes": 8,
      "braces and statements, which MDX runs": 4,
    });
  }, 120_000);

  it.each([
    ["~one~", "single tildes, which micromark strikes through"],
    ["C\n-|", "the parsers, which read the text otherwise"],
    ["-\n\n\n-", "the parsers, which read the text otherwise"],
    ["[x](javascript:alert(1))", "unsafe URLs, which Markdown removes"],
    ["Press <kbd>K</kbd>.", "raw HTML, which MDX draws as JSX"],
    ["a\n\n    code", "indentation, which MDX does not read as code"],
  ])("finds what makes %j differ", (source, cause) => {
    expect([...findCauses(source)]).toEqual([cause]);
  });

  it("covers most of the corpus", () => {
    expect(accepted.length).toBe(35);
  });

  it.each(accepted.map((document) => [document.id, document]))(
    "draws %s the same compiled as MDX as read as Markdown with tags",
    (_id, { source }) => {
      expect(
        renderToStaticMarkup(
          <Markdown source={source} components={corpusComponents} />,
        ),
      ).toBe(drawMdx(source));
    },
  );
});
