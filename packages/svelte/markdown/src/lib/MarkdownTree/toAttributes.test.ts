import type { Element } from "hast";
import { describe, expect, it } from "vitest";
import toAttributes from "./toAttributes.js";

/** An element with the given properties. */
function element(properties: Element["properties"]): Element {
  return { type: "element", tagName: "span", properties, children: [] };
}

describe("toAttributes", () => {
  it("spells names as Svelte expects them", () => {
    expect(
      toAttributes(
        element({
          className: ["a", "b"],
          htmlFor: "x",
          dataFootnoteRef: true,
          ariaDescribedBy: "footnote-label",
          iconSet: "brand",
          "data-kind": "x",
        }),
      ),
    ).toEqual({
      class: "a b",
      for: "x",
      "data-footnote-ref": true,
      "aria-describedby": "footnote-label",
      iconSet: "brand",
      "data-kind": "x",
    });
  });

  it("writes numbers as text and leaves out absent values", () => {
    expect(
      toAttributes(
        element({
          tabIndex: 0,
          start: 3,
          hidden: false,
          a: null,
          b: Number.NaN,
        }),
      ),
    ).toEqual({ tabIndex: "0", start: "3", hidden: false });
  });

  it("draws a property named after an Object member as itself", () => {
    expect(toAttributes(element({ constructor: "x", valueOf: "y" }))).toEqual({
      constructor: "x",
      valueOf: "y",
    });
  });
});
