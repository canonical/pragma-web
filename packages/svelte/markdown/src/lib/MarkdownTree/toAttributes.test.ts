import type { MarkdownElement } from "@canonical/markdown-core";
import { describe, expect, it } from "vitest";
import { toElementAttributes, toTagProps } from "./toAttributes.js";

/** An element with the given properties. */
function element(
  tagName: string,
  properties: MarkdownElement["properties"],
): MarkdownElement {
  return { type: "element", tagName, properties, children: [] };
}

describe("toElementAttributes", () => {
  it("picks the properties the core lists for the tag, spelled for HTML", () => {
    expect(
      toElementAttributes(
        element("a", {
          id: "user-content-fnref-1",
          href: "#x",
          dataFootnoteRef: true,
          ariaDescribedBy: "footnote-label",
          className: ["data-footnote-backref"],
        }),
      ),
    ).toEqual({
      id: "user-content-fnref-1",
      href: "#x",
      "data-footnote-ref": true,
      "aria-describedby": "footnote-label",
      class: "data-footnote-backref",
    });
  });

  it("draws no property the core does not list for the tag", () => {
    expect(
      toElementAttributes(
        element("p", { id: "x-y", className: ["a"], innerHTML: "<img>" }),
      ),
    ).toEqual({});
    expect(
      toElementAttributes(element("ol", { start: 3, href: "/x" })),
    ).toEqual({ start: 3 });
  });
});

describe("toTagProps", () => {
  it("passes a tag's attributes as written, each as its own prop", () => {
    expect(
      toTagProps(element("Icon", { iconSet: "brand", open: true })),
    ).toEqual({ iconSet: "brand", open: true });
  });
});
