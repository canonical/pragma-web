import type { Element } from "hast";
import { visit } from "unist-util-visit";
import { describe, expect, it } from "vitest";
import { findTagAttributeProblem } from "../../lib/attributes/index.js";
import {
  type ContentRule,
  ELEMENT_CONTENT,
  ELEMENT_EXCLUSIONS,
  ELEMENT_PROPERTIES,
} from "../../lib/elements/index.js";
import { guardTree } from "../../lib/guardTree/index.js";
import { isTagName } from "../../lib/tags/index.js";
import { CORPUS_TAGS, hostileTrees } from "../corpus.js";
import { createRandom, FUZZ_TAGS, generateNesting } from "../fuzz.js";

describe("hostile stored trees", () => {
  it.each(hostileTrees.map((tree) => [tree.id, tree]))(
    "keep nothing the reader could not produce for %s",
    (_id, { tree }) => {
      visit(
        guardTree(tree, { tagNames: CORPUS_TAGS }),
        "element",
        (element: Element) => {
          for (const [name, value] of Object.entries(element.properties)) {
            if (isTagName(element.tagName)) {
              expect(findTagAttributeProblem(name, value)).toBeUndefined();
            } else {
              expect(
                Object.keys(ELEMENT_PROPERTIES[element.tagName] ?? {}),
              ).toContain(name);
            }
          }
        },
      );
    },
  );

  it.each(hostileTrees.map((tree) => [tree.id, tree]))(
    "guard %s to the tree the corpus expects",
    (_id, { tree, guarded }) => {
      expect(guardTree(tree, { tagNames: CORPUS_TAGS })).toEqual(guarded);
    },
  );
});

describe("random nesting", () => {
  /** Every placement in a guarded tree that `ELEMENT_CONTENT` or `ELEMENT_EXCLUSIONS` refuses. */
  function findMisplaced(
    nodes: readonly unknown[],
    context: string,
    excluded: readonly string[],
  ): string[] {
    const rule = ELEMENT_CONTENT[context] as ContentRule;
    return nodes.flatMap((node) => {
      const { type, tagName, value, children } = node as {
        type: string;
        tagName: string;
        value: string;
        children: unknown[];
      };
      if (type === "text") {
        return rule.text || /^\s*$/.test(value) ? [] : [`text in ${context}`];
      }
      const drawnByComponent = FUZZ_TAGS.includes(tagName);
      const problems =
        drawnByComponent ||
        (rule.elements.includes(tagName) && !excluded.includes(tagName))
          ? []
          : [`${tagName} in ${context}`];
      return [
        ...problems,
        ...findMisplaced(children, drawnByComponent ? context : tagName, [
          ...excluded,
          ...(ELEMENT_EXCLUSIONS[tagName] ?? []),
        ]),
      ];
    });
  }

  it("guards every random nesting into placements a browser keeps", () => {
    const random = createRandom(7);
    for (let run = 0; run < 2_000; run += 1) {
      const guarded = guardTree(generateNesting(random), {
        tagNames: FUZZ_TAGS,
      });

      expect(findMisplaced(guarded.children, "root", [])).toEqual([]);
      expect(guardTree(guarded, { tagNames: FUZZ_TAGS })).toEqual(guarded);
    }
  });
});
