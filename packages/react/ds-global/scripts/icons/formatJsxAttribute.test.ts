import { describe, expect, it } from "vitest";
import formatJsxAttribute from "./formatJsxAttribute.js";

describe("formatJsxAttribute", () => {
  it("camel-cases the name", () => {
    expect(formatJsxAttribute("fill-rule", "evenodd")).toBe(
      'fillRule="evenodd"',
    );
  });

  it("keeps xmlns as it is", () => {
    expect(formatJsxAttribute("xmlns", "http://www.w3.org/2000/svg")).toBe(
      'xmlns="http://www.w3.org/2000/svg"',
    );
  });

  it("respells a style as an object", () => {
    expect(formatJsxAttribute("style", "fill:red")).toBe(
      'style={{ fill: "red" }}',
    );
  });

  it("writes a scoped id as a template literal", () => {
    expect(formatJsxAttribute("mask", "url(#{id}-cut)")).toBe(
      // biome-ignore lint/suspicious/noTemplateCurlyInString: the generated source holds a template literal
      "mask={`url(#${id}-cut)`}",
    );
  });
});
