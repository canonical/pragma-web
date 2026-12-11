import { describe, expect, it } from "vitest";
import { guardTree } from "../../lib/guardTree/index.js";
import { readMarkdown } from "../../lib/readMarkdown/index.js";
import { createRandom, FUZZ_TAGS, generateMarkdown } from "../fuzz.js";

const RUNS = 2_000;

describe("random Markdown", () => {
  it.each([
    [[], true],
    [[], false],
    [FUZZ_TAGS, true],
    [FUZZ_TAGS, false],
  ] as const)(
    "never makes reading throw, and reads trees the guard keeps (tags: %j, sanitize: %s)",
    (tags, sanitize) => {
      const random = createRandom(tags.length * 2 + (sanitize ? 1 : 0) + 10);
      for (let run = 0; run < RUNS; run += 1) {
        const source = generateMarkdown(random);
        const { tree } = readMarkdown(source, { tags, sanitize });

        expect(guardTree(tree, { tagNames: FUZZ_TAGS }), source).toEqual(tree);
      }
    },
    120_000,
  );
});
