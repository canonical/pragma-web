// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import makeElement from "./makeElement.js";

describe("makeElement", () => {
  it("makes an element with its classes and content", () => {
    const element = makeElement("span", "a b", "<i>x</i>");
    expect(element.outerHTML).toBe('<span class="a b"><i>x</i></span>');
  });
  it("makes a bare element when given only a tag", () => {
    expect(makeElement("div").outerHTML).toBe('<div class=""></div>');
  });
});
