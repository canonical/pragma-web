import { describe, expect, it } from "vitest";
import toAttributeName from "./toAttributeName.js";

describe("toAttributeName", () => {
  it.each([
    ["className", "class"],
    ["htmlFor", "for"],
    ["dataFootnoteRef", "data-footnote-ref"],
    ["ariaDescribedBy", "aria-describedby"],
    ["href", "href"],
    ["data", "data"],
    ["toString", "toString"],
  ])("spells %s as %s", (name, attribute) => {
    expect(toAttributeName(name)).toBe(attribute);
  });
});
