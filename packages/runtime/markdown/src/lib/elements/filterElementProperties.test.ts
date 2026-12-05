import { describe, expect, it } from "vitest";
import filterElementProperties from "./filterElementProperties.js";

describe("filterElementProperties", () => {
  it("keeps what an element may carry, with the values it may take", () => {
    expect(
      filterElementProperties("a", {
        href: "https://example.com",
        title: "t",
        className: ["data-footnote-backref"],
        target: "_top",
      }),
    ).toEqual({
      href: "https://example.com",
      title: "t",
      className: ["data-footnote-backref"],
    });
  });

  it("empties an unsafe URL and drops a URL that is not text", () => {
    expect(
      filterElementProperties("img", { src: "javascript:x", alt: ["a"] }),
    ).toEqual({ src: "" });
    expect(filterElementProperties("a", { href: true })).toEqual({});
  });

  it("drops a value that is not allowed, or a list with one", () => {
    expect(
      filterElementProperties("input", { type: "submit", checked: "yes" }),
    ).toEqual({});
    expect(
      filterElementProperties("li", { className: ["task-list-item", "x"] }),
    ).toEqual({});
  });

  it("keeps nothing on an element it does not list", () => {
    expect(
      filterElementProperties("span", { title: "t", toString: "x" }),
    ).toEqual({});
  });
});
