import {
  featureDocuments,
  hostileDocuments,
  hostileTrees,
  markdownDocuments,
  proseDocuments,
} from "@canonical/markdown-core/testing";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import {
  Markdown,
  type MarkdownComponents,
  MarkdownTree,
} from "../../lib/index.js";
import { corpusComponents } from "../corpus/index.js";
import normalizeMarkup, { isSameMarkup } from "../normalizeMarkup.js";

/** Expect Svelte's markup to draw what the corpus's canonical HTML draws. */
function expectSameMarkup(drawn: string, expected: string): void {
  expect(
    isSameMarkup(drawn, expected) ? expected : normalizeMarkup(drawn),
  ).toBe(expected);
}

/** Render a text on the server with a components map. */
function draw(source: string, components = corpusComponents): string {
  return render(Markdown, { props: { source, components } }).body;
}

describe("corpus", () => {
  it.each(
    [
      ...featureDocuments,
      ...markdownDocuments,
      ...proseDocuments,
      ...hostileDocuments,
    ].map((document) => [document.id, document]),
  )("draws %s as the corpus expects", (_id, document) => {
    expectSameMarkup(draw(document.source), document.html);
  });

  it.each(proseDocuments.map((document) => [document.id, document]))(
    "draws prose %s the same with tags as without",
    (_id, document) => {
      expect(normalizeMarkup(draw(document.source))).toBe(
        normalizeMarkup(draw(document.source, {} as MarkdownComponents)),
      );
    },
  );

  it.each(hostileTrees.map((entry) => [entry.id, entry]))(
    "draws stored tree %s as the corpus expects",
    (_id, { tree, html }) => {
      expectSameMarkup(
        render(MarkdownTree, {
          props: {
            tree: JSON.parse(JSON.stringify(tree)),
            components: corpusComponents,
          },
        }).body,
        html,
      );
    },
  );
});
