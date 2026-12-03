// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import serializeElement from "./serializeElement.js";

const find = (selector: string): HTMLElement =>
  document.querySelector(selector) as HTMLElement;

beforeEach(() => {
  document.body.className = "page";
  document.body.innerHTML =
    '<main id="out" class="list"><p>before</p><figure id="one"><span class="keep">kept</span><span class="drop">dropped</span><input class="field"><textarea class="area"></textarea></figure></main>';
});

describe("serializeElement", () => {
  it("writes the element whole, as markup that is well formed", () => {
    const markup = serializeElement(find("#one"));
    expect(markup).toContain('<figure id="one"');
    expect(markup).toContain('<span class="keep">kept</span>');
    expect(() =>
      new DOMParser().parseFromString(markup, "application/xml"),
    ).not.toThrow();
  });
  it("wraps it in an empty copy of each ancestor, which takes no room, up to but not including the root", () => {
    const markup = serializeElement(find("#one"));
    expect(markup).toMatch(
      /^<body[^>]*class="page"[^>]*style="display: contents"/,
    );
    expect(markup).toMatch(
      /<main[^>]*id="out"[^>]*class="list"[^>]*style="display: contents"/,
    );
    expect(markup).not.toContain("before");
    expect(markup).not.toContain("<html");
  });
  it("leaves out the parts it is asked to", () => {
    const markup = serializeElement(find("#one"), ".drop, .area");
    expect(markup).not.toContain("dropped");
    expect(markup).not.toContain("textarea");
    expect(markup).toContain("kept");
  });
  it("writes what was typed into a field, which a field's markup does not carry", () => {
    (find(".field") as HTMLInputElement).value = "Fix the bike";
    (find(".area") as HTMLTextAreaElement).value = "and the bell";
    const markup = serializeElement(find("#one"));
    expect(markup).toContain('value="Fix the bike"');
    expect(markup).toContain(">and the bell</textarea>");
  });
  it("leaves the page as it was", () => {
    const before = document.body.innerHTML;
    serializeElement(find("#one"), ".drop");
    expect(document.body.innerHTML).toBe(before);
  });
});
