import { describe, expect, it } from "vitest";
import defaultProfile from "./defaultProfile.js";
import mergeProfile from "./mergeProfile.js";

describe("mergeProfile", () => {
  it("is the default when nothing differs", () => {
    expect(mergeProfile()).toEqual(defaultProfile);
  });
  it("replaces what is given and keeps the rest", () => {
    const merged = mergeProfile({ line: ".line", laterText: "later" });
    expect(merged.line).toBe(".line");
    expect(merged.laterText).toBe("later");
    expect(merged.laterClass).toBe("later");
  });
  it("merges shells, scroll selectors and words key by key", () => {
    const merged = mergeProfile({
      shells: { watch: "<div class='mo-screen'></div>" },
      scroll: { wheel: ".main" },
      words: { play: "Go" },
    });
    expect(Object.keys(merged.shells)).toEqual(["phone", "wide", "watch"]);
    expect(merged.scroll).toEqual({ touch: ":scope > *", wheel: ".main" });
    expect(merged.words.play).toBe("Go");
    expect(merged.words.pause).toBe("Pause");
  });
});
