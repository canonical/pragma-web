import type { Element } from "hast";
import { describe, expect, it } from "vitest";
import { toElementAttributes, toTagProps } from "./toAttributes.js";

/** An element with the given properties. */
function element(properties: Element["properties"]): Element {
  return { type: "element", tagName: "a", properties, children: [] };
}

describe("toElementAttributes", () => {
  it("picks the attributes Markdown produces by name, spelled for HTML", () => {
    expect(
      toElementAttributes(
        element({
          id: "user-content-fnref-1",
          className: ["a", "b"],
          href: "#x",
          dataFootnoteRef: true,
          ariaDescribedBy: "footnote-label",
          start: 3,
          checked: false,
        }),
      ),
    ).toMatchObject({
      id: "user-content-fnref-1",
      class: "a b",
      href: "#x",
      "data-footnote-ref": true,
      "aria-describedby": "footnote-label",
      start: 3,
      checked: false,
    });
  });

  it("draws no other property, and leaves absent values out", () => {
    const attributes = toElementAttributes(
      element({
        innerHTML: "<img>",
        tabIndex: 0,
        hidden: true,
        iconSet: "x",
        title: null,
        alt: Number.NaN,
      }),
    );

    expect(
      Object.values(attributes).filter((value) => value !== undefined),
    ).toEqual([]);
  });
});

describe("toTagProps", () => {
  it("passes a tag's attributes as written, each as its own prop", () => {
    expect(toTagProps(element({ iconSet: "brand", open: true }))).toEqual({
      iconSet: "brand",
      open: true,
    });
  });
});
