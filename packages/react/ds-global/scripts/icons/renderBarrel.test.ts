import { describe, expect, it } from "vitest";
import { GENERATED_NOTICE } from "./constants.js";
import renderBarrel from "./renderBarrel.js";

describe("renderBarrel", () => {
  it("exports each component, sorted without regard to case", () => {
    expect(renderBarrel(["branch-merge", "branch-merged"])).toBe(
      `${GENERATED_NOTICE}
export { default as BranchMergedIcon } from "./BranchMergedIcon.js";
export { default as BranchMergeIcon } from "./BranchMergeIcon.js";
`,
    );
  });
});
