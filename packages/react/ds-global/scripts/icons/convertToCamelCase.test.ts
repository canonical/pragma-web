import { describe, expect, it } from "vitest";
import convertToCamelCase from "./convertToCamelCase.js";

describe("convertToCamelCase", () => {
  it("joins hyphenated and namespaced names", () => {
    expect(convertToCamelCase("fill-rule")).toBe("fillRule");
    expect(convertToCamelCase("xlink:href")).toBe("xlinkHref");
  });

  it("keeps a single word", () => {
    expect(convertToCamelCase("fill")).toBe("fill");
  });
});
