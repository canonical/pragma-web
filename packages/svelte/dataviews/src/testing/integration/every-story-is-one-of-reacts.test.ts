import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { listStoryIds } from "../../../testing/index.js";

describe("every story is one of React's", () => {
  let reacts: readonly string[] = [];
  let own: readonly string[] = [];
  beforeAll(() => {
    // Both are resolved from the package root, where the suite runs.
    reacts = listStoryIds(path.resolve("../../react/dataviews"));
    own = listStoryIds(path.resolve("."));
  }, 120_000);

  it("lists no story or page that React's Storybook lacks", () => {
    const known = new Set(reacts);

    expect(own.filter((id) => !known.has(id))).toEqual([]);
  });

  it("twins every story and page of React's Storybook", () => {
    const drawn = new Set(own);

    // An index that lists nothing would miss nothing.
    expect(reacts.length).toBeGreaterThan(0);
    expect(reacts.filter((id) => !drawn.has(id))).toEqual([]);
  });
});
