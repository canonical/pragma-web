import {
  featureDocuments,
  hostileDocuments,
  hostileTrees,
  markdownDocuments,
  proseDocuments,
} from "@canonical/markdown-core/testing";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { corpusComponents } from "../../../testing/corpusComponents.js";
import { Markdown, MarkdownTree } from "../../index.js";

/**
 * Parse drawn markup, without the image preloads React's server renderer
 * adds, so it compares with the corpus's canonical HTML whatever the
 * attribute order and escaping.
 */
function parse(html: string): DocumentFragment {
  const template = document.createElement("template");
  template.innerHTML = html;
  for (const preload of template.content.querySelectorAll(
    'link[rel="preload"]',
  )) {
    preload.remove();
  }
  return template.content;
}

/** Expect React's markup to draw what the corpus's HTML draws. */
function expectSameMarkup(drawn: string, expected: string): void {
  const same = parse(drawn).isEqualNode(parse(expected));
  expect(same ? expected : drawn).toBe(expected);
}

describe("corpus", () => {
  it.each(featureDocuments.map((document) => [document.id, document]))(
    "draws %s as the corpus expects",
    (_id, document) => {
      expectSameMarkup(
        renderToStaticMarkup(
          <Markdown source={document.source} components={corpusComponents} />,
        ),
        document.html,
      );
    },
  );

  it.each(
    [...markdownDocuments, ...proseDocuments, ...hostileDocuments].map(
      (document) => [document.id, document],
    ),
  )("draws %s as the corpus expects", (_id, document) => {
    expectSameMarkup(
      renderToStaticMarkup(
        <Markdown source={document.source} components={corpusComponents} />,
      ),
      document.html,
    );
  });

  it.each(proseDocuments.map((document) => [document.id, document]))(
    "draws prose %s the same with tags as without",
    (_id, document) => {
      expect(
        renderToStaticMarkup(
          <Markdown source={document.source} components={corpusComponents} />,
        ),
      ).toBe(
        renderToStaticMarkup(
          <Markdown source={document.source} components={{}} />,
        ),
      );
    },
  );

  it.each(hostileTrees.map((tree) => [tree.id, tree]))(
    "draws stored tree %s as the corpus expects",
    (_id, { tree, html }) => {
      expectSameMarkup(
        renderToStaticMarkup(
          <MarkdownTree
            tree={JSON.parse(JSON.stringify(tree))}
            components={corpusComponents}
          />,
        ),
        html,
      );
    },
  );
});
