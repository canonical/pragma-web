import { describe, expect, it } from "vitest";
import { resolveMessages } from "../messages/index.js";
import spellCount from "./spellCount.js";

describe("spellCount", () => {
  const messages = resolveMessages({});

  it("says a count, or how many there are at least", () => {
    expect(spellCount({ kind: "exact", value: 2 }, messages)).toBe("2");
    expect(spellCount({ kind: "at-least", value: 1200 }, messages)).toBe(
      messages.facetCount({ kind: "at-least", value: 1200 }),
    );
  });

  it("counts none for a value the facet does not list", () => {
    expect(spellCount(undefined, messages)).toBe("0");
  });

  it("says nothing where the source could not count", () => {
    expect(spellCount({ kind: "unknown" }, messages)).toBeNull();
  });
});
