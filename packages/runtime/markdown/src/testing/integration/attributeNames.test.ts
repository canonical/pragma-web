import { visit } from "unist-util-visit";
import { describe, expect, it } from "vitest";
import { PROTOTYPE_NAMES } from "../../lib/attributes/index.js";
import { guardTree } from "../../lib/guardTree/index.js";
import { readMarkdown } from "../../lib/readMarkdown/index.js";
import {
  createRandom,
  FUZZ_TAGS,
  generateText,
  generateTree,
} from "../fuzz.js";

const RUNS = 500;

/** The names of every property in a tree that an object inherits. */
function findInheritedNames(tree: unknown): string[] {
  const found: string[] = [];
  visit(tree as never, "element", (element: { properties: object }) => {
    found.push(
      ...Object.keys(element.properties).filter((name) =>
        PROTOTYPE_NAMES.has(name),
      ),
    );
  });
  return found;
}

describe("attribute names from a hazardous pool", () => {
  it.each([true, false])(
    "never make reading throw, nor reach the tree (sanitize: %s)",
    (sanitize) => {
      const random = createRandom(sanitize ? 1 : 2);
      for (let run = 0; run < RUNS; run += 1) {
        const source = generateText(random);
        const { tree } = readMarkdown(source, { tags: FUZZ_TAGS, sanitize });

        expect(findInheritedNames(tree), source).toEqual([]);
      }
    },
    60_000,
  );

  it("never make guarding a JSON tree throw, nor reach the guarded tree", () => {
    const random = createRandom(3);
    for (let run = 0; run < RUNS; run += 1) {
      const tree = generateTree(random);

      expect(
        findInheritedNames(guardTree(tree, { tagNames: FUZZ_TAGS })),
        JSON.stringify(tree),
      ).toEqual([]);
    }
  }, 60_000);
});
