import { describe, expect, it } from "vitest";
import formatComponentName from "./formatComponentName.js";

describe("formatComponentName", () => {
  it("names a component after its icon", () => {
    expect(formatComponentName("arrow-down")).toBe("ArrowDownIcon");
  });
});
