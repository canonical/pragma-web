import { describe, expect, it } from "vitest";
import findNearest from "./findNearest.js";

const chain = [
  { uri: "https://ds.canonical.com/Component", curie: "ds:Component" },
  { uri: "https://ds.canonical.com/UIBlock", curie: "ds:UIBlock" },
];

describe("findNearest", () => {
  it("answers from the nearest class that has an answer", () => {
    const table = new Map([
      ["ds:UIBlock", "block"],
      ["ds:Component", "component"],
    ]);

    expect(findNearest(chain, (name) => table.get(name))).toBe("component");
  });

  it("falls back to an ancestor, asked by its IRI or its compact name", () => {
    expect(
      findNearest(chain, (name) =>
        name === "https://ds.canonical.com/UIBlock" ? "by IRI" : undefined,
      ),
    ).toBe("by IRI");
    expect(
      findNearest(chain, (name) =>
        name === "ds:UIBlock" ? "by name" : undefined,
      ),
    ).toBe("by name");
  });

  it("answers nothing when no class has an answer", () => {
    expect(findNearest(chain, () => undefined)).toBeUndefined();
    expect(findNearest([], () => "never asked")).toBeUndefined();
  });
});
