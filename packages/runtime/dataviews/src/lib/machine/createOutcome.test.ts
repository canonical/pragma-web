import { describe, expect, it } from "vitest";
import {
  buildPage,
  createManualSource,
  NOTHING_DECLARED,
  readId,
} from "../../../testing/index.js";
import { createCollection } from "../collection/index.js";
import { createDataViewsProvider } from "../provider/index.js";
import createOutcome from "./createOutcome.js";
import type { CountedWords } from "./types.js";

const EXACT = { pageable: "exact", matched: "exact" } as const;

/** Two parts of one page, which say things over a result still pending. */
const createParts = () => {
  const source = createManualSource({
    capabilities: { ...NOTHING_DECLARED, counts: EXACT },
  });
  const provider = createDataViewsProvider({
    collection: createCollection({
      identify: readId,
      fields: [{ field: "name", kind: "text" }],
    }),
    source: source.source,
  });
  provider.observe();
  const result = provider.store.result.state;
  const said: string[] = [];
  const createPart = (name: string) =>
    createOutcome(result, (text) => void said.push(`${name}: ${text}`));
  return {
    said,
    first: createPart("first"),
    second: createPart("second"),
    answer: () =>
      source.readLatest().deliver({ status: "succeeded", page: buildPage([]) }),
  };
};

const words: CountedWords = (count) =>
  count.kind === "exact" ? `${count.value} left` : "uncounted";

describe("createOutcome", () => {
  it("waits for the result, then says the words once", () => {
    const { said, first, answer } = createParts();
    first.say(words);
    expect(said).toEqual([]);
    answer();
    first.settle();
    first.settle();
    expect(said).toEqual(["first: 0 left"]);
    first.say(words);
    expect(said).toHaveLength(2);
  });

  it("says the last outcome of the page alone, in its own part's voice", () => {
    const { said, first, second, answer } = createParts();
    first.say(words);
    second.say(words);
    first.drop();
    answer();
    first.settle();
    expect(said).toEqual(["second: 0 left"]);
  });

  it("says nothing it dropped", () => {
    const { said, first, answer } = createParts();
    first.say(words);
    first.drop();
    answer();
    first.settle();
    expect(said).toEqual([]);
  });
});
