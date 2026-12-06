import { tests as specExamples } from "commonmark-spec";
import { describe, expect, it } from "vitest";
import { guardTree } from "../../lib/guardTree/index.js";
import { readMarkdown } from "../../lib/readMarkdown/index.js";
import {
  CORPUS_TAGS,
  featureDocuments,
  hostileDocuments,
  proseDocuments,
} from "../corpus.js";
import * as fixtures from "../fixtures.js";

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
  ...Object.entries(fixtures).flatMap(([name, value]: [string, unknown]) =>
    typeof value === "string" ? [[name, value] as const] : [],
  ),
];

describe("trees the reader produces", () => {
  it.each(documents)("pass the guard unchanged for %s", (_name, source) => {
    for (const tags of [[], CORPUS_TAGS]) {
      for (const sanitize of [true, false]) {
        const { tree } = readMarkdown(source, { tags, sanitize });

        expect(guardTree(tree, { tagNames: CORPUS_TAGS })).toEqual(tree);
      }
    }
  });
});
