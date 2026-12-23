import { describe, expect, it } from "vitest";
import isInState from "./isInState.js";

const LINK = {
  role: "link",
  name: "Next",
  description: "of 3 pages",
  href: "/machines?status=failed&page=2",
  in: ["Pagination"],
  current: undefined,
  checked: true,
  text: "Next\u00a0page",
};

describe("isInState", () => {
  it.each([
    ["in", "Pagination", true],
    ["in", "Filters", false],
    ["descriptionIncludes", "3 pages", true],
    ["descriptionIncludes", "4 pages", false],
    ["textIncludes", "Next page", true],
    ["textIncludes", "Last", false],
    ["href", "?status=failed&page=2", true],
    ["href", "?status=failed", false],
    ["hrefHas", { status: ["failed"], q: [] }, true],
    ["hrefHas", { status: [] }, false],
    ["checked", true, true],
    ["checked", "mixed", false],
  ])("reads %s against %j as %s", (state, wanted, expected) => {
    expect(isInState(LINK, state, wanted)).toBe(expected);
  });

  it("takes null for a state left out, and for nothing else", () => {
    expect(isInState(LINK, "current", null)).toBe(true);
    expect(isInState(LINK, "disabled", null)).toBe(true);
    expect(isInState(LINK, "disabled", false)).toBe(false);
    const field = { ...LINK, value: "", invalid: false };
    expect(isInState(field, "value", null)).toBe(false);
    expect(isInState(field, "invalid", null)).toBe(false);
  });

  it("reads text whose template leaves lines and spaces around it", () => {
    const status = { role: "status", name: null, text: "\n  2 records\n" };
    expect(isInState(status, "text", "2 records")).toBe(true);
    const select = { ...status, options: ["\n No\n view "] };
    expect(isInState(select, "options", ["No view"])).toBe(true);
    const inside = { ...status, in: ["\n Filters "] };
    expect(isInState(inside, "in", "Filters")).toBe(true);
  });

  it("finds no place or address where the control has none", () => {
    const text = { role: "status", name: null };
    expect(isInState(text, "in", "Pagination")).toBe(false);
    expect(isInState(text, "href", "?page=2")).toBe(false);
    expect(isInState(text, "descriptionIncludes", "null")).toBe(false);
    expect(isInState(text, "textIncludes", "null")).toBe(false);
  });
});
