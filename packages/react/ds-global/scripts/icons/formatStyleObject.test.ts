import { describe, expect, it } from "vitest";
import formatStyleObject from "./formatStyleObject.js";

describe("formatStyleObject", () => {
  it("respells declarations as object entries", () => {
    expect(formatStyleObject("fill:currentColor; fill-rule:evenodd;")).toBe(
      '{{ fill: "currentColor", fillRule: "evenodd" }}',
    );
  });

  it("keeps a colon inside a value", () => {
    expect(formatStyleObject("background:url(a:b)")).toBe(
      '{{ background: "url(a:b)" }}',
    );
  });
});
