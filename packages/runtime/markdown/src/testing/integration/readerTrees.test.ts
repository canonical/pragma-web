import { tests as specExamples } from "commonmark-spec";
import { describe, expect, it } from "vitest";
import { guardTree } from "../../lib/guardTree/index.js";
import { DEFAULT_LIMITS, MAX_TREE_NODES } from "../../lib/limits/constants.js";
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

/** A text of the longest length read by default, repeating a unit. */
function fill(unit: string, head = ""): string {
  return (head + unit.repeat(DEFAULT_LIMITS.maxLength)).slice(
    0,
    DEFAULT_LIMITS.maxLength,
  );
}

/** How many nodes a tree holds, its root left out. */
function countNodes(node: { children?: unknown[] }): number {
  return (node.children ?? []).reduce<number>(
    (total, child) => total + 1 + countNodes(child as typeof node),
    0,
  );
}

describe("the densest texts the reader reads", () => {
  it.each([
    ["nested quotes", fill(`${">".repeat(120)}a\n\n`)],
    ["nested lists", fill(`${"- ".repeat(60)}a\n\n`)],
    ["references to one note", fill("[^a]", "[^a]:\n\n")],
    [
      "table cells filled in",
      `|${"a|".repeat(256)}\n${"|-".repeat(256)}|\n${"a\n".repeat(30_000)}`,
    ],
  ])(
    "stay inside the guard's node budget: %s",
    (_name, source) => {
      const { tree, errors } = readMarkdown(source);

      expect(errors).toEqual([]);
      expect(countNodes(tree)).toBeLessThan(MAX_TREE_NODES * 0.9);
      expect(guardTree(tree)).toEqual(tree);
    },
    60_000,
  );
});
