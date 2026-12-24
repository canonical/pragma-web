import path from "node:path";
import { describe, expect, it } from "vitest";
import { listStoryIds } from "../../../testing/index.js";

describe("every story is one of React's", () => {
  it("lists no story or page that React's Storybook lacks", () => {
    // Both are resolved from the package root, where the suite runs.
    const reacts = new Set(listStoryIds(path.resolve("../../react/dataviews")));
    const own = listStoryIds(path.resolve("."));

    expect(reacts.size).toBeGreaterThan(0);
    expect(own.filter((id) => !reacts.has(id))).toEqual([]);
  }, 60_000);
});
