import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { listStoryIds } from "../../../testing/index.js";

/** The ids of one list that the other lacks. */
const listMissing = (
  ids: readonly string[],
  from: readonly string[],
): readonly string[] => {
  const held = new Set(from);
  return ids.filter((id) => !held.has(id));
};

describe("every story and page is one of React's, and every one of React's is here", () => {
  let reacts: readonly string[];
  let own: readonly string[];

  beforeAll(() => {
    // Both are resolved from the package root, where the suite runs.
    reacts = listStoryIds(path.resolve("../../react/dataviews"));
    own = listStoryIds(path.resolve("."));
  }, 60_000);

  it("lists every story and page React's Storybook has", () => {
    expect(reacts.length).toBeGreaterThan(0);
    expect(listMissing(reacts, own)).toEqual([]);
  });

  it("lists no story or page that React's Storybook lacks", () => {
    expect(listMissing(own, reacts)).toEqual([]);
  });
});
