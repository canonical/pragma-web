import type { Element } from "hast";
import { visit } from "unist-util-visit";
import { describe, expect, it } from "vitest";
import { findTagAttributeProblem } from "../../lib/attributes/index.js";
import { ELEMENT_PROPERTIES } from "../../lib/elements/index.js";
import { guardTree } from "../../lib/guardTree/index.js";
import { isTagName } from "../../lib/tags/index.js";
import { CORPUS_TAGS, hostileTrees } from "../corpus.js";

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
