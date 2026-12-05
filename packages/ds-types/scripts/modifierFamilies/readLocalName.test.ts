import { describe, expect, it } from "vitest";
import readLocalName from "./readLocalName.js";

describe("readLocalName", () => {
  it("returns the last segment of an IRI", () => {
    expect(
      readLocalName("https://ds.canonical.com/global.modifier.in_progress"),
    ).toBe("in_progress");
  });
});
