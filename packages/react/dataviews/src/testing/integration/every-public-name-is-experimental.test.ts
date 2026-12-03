import path from "node:path";
import { listUnmarkedNames } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";

/** The names one entry point's barrel exports without the tag. */
const listUnmarked = (barrel: string, folder = "src/lib"): readonly string[] =>
  listUnmarkedNames(path.resolve(barrel), path.resolve(folder));

describe("every public name is experimental", () => {
  it("tags every name the root and ./virtualization export", () => {
    expect(listUnmarked("src/lib/index.ts")).toEqual([]);
    expect(listUnmarked("src/lib/virtualization/index.ts")).toEqual([]);
  });

  it("exports one tagged name from ./testing", async () => {
    expect(Object.keys(await import("../index.js"))).toEqual([
      "holdDeferredParts",
    ]);
    expect(listUnmarked("src/testing/index.ts", "src/testing")).toEqual([]);
  });
});
