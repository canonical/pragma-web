import {
  featureDocuments,
  hostileDocuments,
  proseDocuments,
} from "@canonical/markdown-core/testing";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { Markdown } from "../../lib/index.js";
import { corpusComponents } from "../corpus/index.js";
import normalizeMarkup from "../normalizeMarkup.js";

/** Render a text on the server with a components map. */
function draw(source: string, components = corpusComponents): string {
  return render(Markdown, { props: { source, components } }).body;
}

describe("corpus", () => {
  it.each(
    [...featureDocuments, ...proseDocuments, ...hostileDocuments].map(
      (document) => [document.id, document],
    ),
  )("draws %s as the corpus expects", (_id, document) => {
    expect(normalizeMarkup(draw(document.source))).toBe(
      normalizeMarkup(document.html),
    );
  });

  it.each(proseDocuments.map((document) => [document.id, document]))(
    "draws prose %s the same with tags as without",
    (_id, document) => {
      expect(normalizeMarkup(draw(document.source))).toBe(
        normalizeMarkup(draw(document.source, {})),
      );
    },
  );
});
