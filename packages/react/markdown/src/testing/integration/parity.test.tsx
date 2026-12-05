import { readMarkdown } from "@canonical/markdown-core";
import {
  admonitionDocument,
  CORPUS_TAGS,
  type CorpusDocument,
  duplicateHeadingsDocument,
  featureDocuments,
  footnoteDocument,
  gfmDocument,
  proseDocument,
  proseDocuments,
} from "@canonical/markdown-core/testing";
import { evaluateSync } from "@mdx-js/mdx";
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

describe("MDX parity", () => {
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
