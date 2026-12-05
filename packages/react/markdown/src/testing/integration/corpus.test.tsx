import {
  featureDocuments,
  hostileDocuments,
  proseDocuments,
} from "@canonical/markdown-core/testing";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { corpusComponents } from "../../../testing/corpusComponents.js";
import { Markdown } from "../../index.js";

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
    [...proseDocuments, ...hostileDocuments].map((document) => [
      document.id,
      document,
    ]),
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
});
