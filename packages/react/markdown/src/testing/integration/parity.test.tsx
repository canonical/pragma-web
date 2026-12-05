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
function drawMdx(source: string): string {
  const { default: Page } = evaluateSync(source, {
    ...runtime,
    ...MDX_PLUGINS,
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
 * Why compiled MDX draws a text otherwise than `Markdown` does, tested in
 * order; the first that applies names the difference. MDX is a language of
 * its own: it has no indented code, so indentation means nothing to it; no
 * raw HTML (a lower-case tag is a JSX element); it runs braces and
 * `import`/`export` as JavaScript; and it is trusted, so nothing is
 * sanitised. The texts MDX refuses (raw HTML it cannot read as JSX,
 * autolinks in angle brackets, a `<` before a digit) are counted apart.
 */
const CAUSES: readonly (readonly [
  string,
  (source: string, markdown: string, mdx: string) => boolean,
])[] = [
  [
    "expressions and imports, which MDX runs",
    (source) => /[{}]|^(?:import|export)\s/m.test(source),
  ],
  [
    "indentation of four columns, which MDX does not read as code",
    (source, markdown, mdx) =>
      /^(?: {4}|\t)/m.test(source) ||
      markdown.split("<pre>").length > mdx.split("<pre>").length,
  ],
  [
    "raw HTML, which Markdown removes and MDX reads as JSX",
    (source) => /<[a-z!?/]/.test(source),
  ],
  [
    "unsafe URLs and attributes, which Markdown empties or refuses",
    (_source, markdown) => /<a>|<img [^>]*alt|<p>See \.<\/p>/.test(markdown),
  ],
];

/** Name why MDX draws a text otherwise, or say it does not. */
function findCause(source: string, markdown: string, mdx: string): string {
  if (markdown === mdx) {
    return "identical";
  }
  const cause = CAUSES.find(([, applies]) => applies(source, markdown, mdx));
  return cause?.[0] ?? "other";
}

describe("MDX parity", () => {
  it("differs on the CommonMark examples and the corpus only where MDX is not Markdown", () => {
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
      const cause = mdxAccepts(source)
        ? findCause(
            source,
            renderToStaticMarkup(
              <Markdown source={source} components={corpusComponents} />,
            ),
            drawMdx(source),
          )
        : "refused by MDX";
      counts[cause] = (counts[cause] ?? 0) + 1;
    }

    expect(counts).toEqual({
      identical: 540,
      "expressions and imports, which MDX runs": 10,
      "indentation of four columns, which MDX does not read as code": 52,
      "raw HTML, which Markdown removes and MDX reads as JSX": 56,
      "unsafe URLs and attributes, which Markdown empties or refuses": 8,
      "refused by MDX": 109,
    });
  }, 120_000);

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
