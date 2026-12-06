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

describe("corpus", () => {
  it.each(featureDocuments.map((document) => [document.id, document]))(
    "draws %s as the corpus expects",
    (_id, document) => {
      expect(
        renderToStaticMarkup(
          <Markdown source={document.source} components={corpusComponents} />,
        ),
      ).toBe(document.html);
    },
  );

  it.each(
    [...markdownDocuments, ...proseDocuments, ...hostileDocuments].map(
      (document) => [document.id, document],
    ),
  )("draws %s as the corpus expects", (_id, document) => {
    expect(
      renderToStaticMarkup(
        <Markdown source={document.source} components={corpusComponents} />,
      ),
    ).toBe(document.html);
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
    (_id, { tree }) => {
      expect(
        renderToStaticMarkup(
          <MarkdownTree
            tree={JSON.parse(JSON.stringify(tree))}
            components={corpusComponents}
          />,
        ),
      ).toBe(hostileTrees.find((entry) => entry.tree === tree)?.html);
    },
  );
});
