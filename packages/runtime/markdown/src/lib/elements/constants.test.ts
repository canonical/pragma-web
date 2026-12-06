import { describe, expect, it } from "vitest";
import { VOID_ELEMENTS } from "../guardTree/constants.js";
import { ELEMENT_CONTENT } from "./constants.js";

describe("ELEMENT_CONTENT", () => {
  it("has an entry for every element that may hold content", () => {
    const holders = Object.values(ELEMENT_CONTENT)
      .flatMap((content) => content.elements)
      .filter((tagName) => !VOID_ELEMENTS.has(tagName));

    expect(holders.filter((tagName) => !(tagName in ELEMENT_CONTENT))).toEqual(
      [],
    );
  });
});
