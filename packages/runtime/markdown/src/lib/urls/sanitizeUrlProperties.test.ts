import { describe, expect, it } from "vitest";
import sanitizeUrlProperties from "./sanitizeUrlProperties.js";

describe("sanitizeUrlProperties", () => {
  it("empties an unsafe URL attribute on an element HTML defines it for", () => {
    expect(
      sanitizeUrlProperties("a", { href: "javascript:alert(1)", title: "x" }),
    ).toEqual({ href: "", title: "x" });
    expect(
      sanitizeUrlProperties("img", { src: "data:image/png;base64,AA==" }),
    ).toEqual({ src: "" });
  });

  it("keeps safe and relative URLs", () => {
    expect(sanitizeUrlProperties("a", { href: "#user-content-fn-1" })).toEqual({
      href: "#user-content-fn-1",
    });
  });

  it("turns an empty URL attribute into the empty string", () => {
    expect(sanitizeUrlProperties("a", { href: null })).toEqual({ href: "" });
  });

  it("leaves an attribute alone on an element it is not a URL on", () => {
    expect(sanitizeUrlProperties("span", { src: "javascript:x" })).toEqual({
      src: "javascript:x",
    });
  });

  it("treats every URL attribute of a tag as a URL", () => {
    expect(
      sanitizeUrlProperties("Link", {
        href: "javascript:alert(1)",
        src: "data:text/html,x",
        title: "javascript:kept",
      }),
    ).toEqual({ href: "", src: "", title: "javascript:kept" });
  });

  it("does not modify its input", () => {
    const properties = { href: "javascript:alert(1)" };
    sanitizeUrlProperties("a", properties);
    expect(properties.href).toBe("javascript:alert(1)");
  });
});
