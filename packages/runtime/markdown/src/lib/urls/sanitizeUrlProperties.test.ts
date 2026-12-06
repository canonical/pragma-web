import { describe, expect, it } from "vitest";
import sanitizeUrlProperties from "./sanitizeUrlProperties.js";

describe("sanitizeUrlProperties", () => {
  it("empties an unsafe URL attribute", () => {
    expect(
      sanitizeUrlProperties({ href: "javascript:alert(1)", title: "x" }),
    ).toEqual({ href: "", title: "x" });
    expect(
      sanitizeUrlProperties({ src: "data:image/png;base64,AA==" }),
    ).toEqual({ src: "" });
  });

  it("keeps safe and relative URLs", () => {
    expect(sanitizeUrlProperties({ href: "#user-content-fn-1" })).toEqual({
      href: "#user-content-fn-1",
    });
  });

  it("turns an empty URL attribute into the empty string", () => {
    expect(sanitizeUrlProperties({ href: null })).toEqual({ href: "" });
  });

  it.each([
    "HREF",
    "Href",
    "formaction",
    "formAction",
    "SRC",
    "imageSrc",
    "profileHref",
    "postAction",
    "poster",
    "cite",
  ])("guards %s, in any case and on any element", (name) => {
    expect(sanitizeUrlProperties({ [name]: "javascript:alert(1)" })).toEqual({
      [name]: "",
    });
  });

  it("checks every candidate of a srcSet", () => {
    expect(
      sanitizeUrlProperties({ srcSet: "a.png 1x, javascript:alert(1) 2x" }),
    ).toEqual({ srcSet: "" });
    expect(sanitizeUrlProperties({ srcSet: "a.png 1x, b.png 2x" })).toEqual({
      srcSet: "a.png 1x, b.png 2x",
    });
  });

  it("leaves other attributes alone, an icon name among them", () => {
    expect(sanitizeUrlProperties({ icon: "mdi:home" })).toEqual({
      icon: "mdi:home",
    });
    expect(sanitizeUrlProperties({ title: "javascript:kept" })).toEqual({
      title: "javascript:kept",
    });
  });

  it("does not modify its input", () => {
    const properties = { href: "javascript:alert(1)" };
    sanitizeUrlProperties(properties);
    expect(properties.href).toBe("javascript:alert(1)");
  });
});
