import { readMarkdown } from "@canonical/markdown-core";
import { guardTree } from "@canonical/markdown-core/draw";
import {
  CORPUS_TAGS,
  featureDocuments,
  hostileDocuments,
  proseDocuments,
} from "@canonical/markdown-core/testing";
import { tests as specExamples } from "commonmark-spec";
import { type Components, toJsxRuntime } from "hast-util-to-jsx-runtime";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { corpusComponents } from "../../../testing/corpusComponents.js";
import { defaultComponents, MarkdownTree } from "../../index.js";
import type { MarkdownComponents } from "../../lib/types.js";

const documents: readonly (readonly [string, string])[] = [
  ...specExamples.map(
    (example) =>
      [
        `CommonMark ${example.number}`,
        example.markdown.replace(/→/g, "\t"),
      ] as const,
  ),
  ...[...featureDocuments, ...proseDocuments, ...hostileDocuments].map(
    (document) => [document.id, document.source] as const,
  ),
];

const maps: readonly MarkdownComponents[] = [
  {},
  defaultComponents,
  { ...defaultComponents, ...corpusComponents },
];

/** Draw a tree the way the package first did, with hast-util-to-jsx-runtime. */
function drawWithJsxRuntime(
  source: string,
  components: MarkdownComponents,
  sanitize: boolean,
): string {
  const { tree } = readMarkdown(source, {
    sanitize,
    tags: Object.keys(components),
  });
  const guarded = guardTree(tree, {
    tagNames: Object.keys(components),
    sanitize,
  });
  return renderToStaticMarkup(
    toJsxRuntime(guarded, {
      Fragment,
      components: components as Components,
      ignoreInvalidStyle: true,
      jsx,
      jsxs,
      passKeys: true,
      passNode: true,
    }),
  );
}

describe("MarkdownTree against hast-util-to-jsx-runtime", () => {
  it.each(documents)("draws %s to the same HTML", (_name, source) => {
    for (const components of maps) {
      for (const sanitize of [true, false]) {
        const { tree } = readMarkdown(source, {
          sanitize,
          tags: Object.keys(components),
        });

        expect(
          renderToStaticMarkup(
            <MarkdownTree
              tree={tree}
              components={components}
              sanitize={sanitize}
            />,
          ),
        ).toBe(drawWithJsxRuntime(source, components, sanitize));
      }
    }
  });

  it("covers the tags of the corpus", () => {
    expect(Object.keys(corpusComponents).sort()).toEqual(
      [...CORPUS_TAGS].sort(),
    );
  });
});
