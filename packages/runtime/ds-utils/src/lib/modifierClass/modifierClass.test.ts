import { describe, expect, it } from "vitest";
import modifierClass from "./modifierClass.js";

describe("modifierClass", () => {
  it("converts a snake-case value to a kebab-case class", () => {
    expect(modifierClass("in_progress")).toBe("in-progress");
  });

  it("keeps a single-word value as is", () => {
    expect(modifierClass("warning")).toBe("warning");
  });

  it("returns undefined when no value is given", () => {
    expect(modifierClass(undefined)).toBeUndefined();
  });
});
