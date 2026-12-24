import path from "node:path";
import { listUnmarkedNames } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";

/** The names one entry's barrel exports without the tag. */
const listUnmarked = (barrel: string): readonly string[] =>
  listUnmarkedNames(path.resolve(barrel), path.resolve("src/lib"));

describe("every public name is experimental", () => {
  it("tags every name the root, ./server and ./virtualization export", () => {
    // The root names every element's class, which is all an element's own
    // entry exports.
    expect(listUnmarked("src/index.ts")).toEqual([]);
    expect(listUnmarked("src/lib/server/index.ts")).toEqual([]);
    expect(listUnmarked("src/lib/virtualization/index.ts")).toEqual([]);
  });
});
