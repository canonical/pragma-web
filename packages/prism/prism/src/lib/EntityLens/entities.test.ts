import { describe, expect, it } from "vitest";
import entities from "./entities.js";

describe("entities", () => {
  it("identifies a thing of the list by its IRI and lists it by its slots", () => {
    expect(entities.identify({ uri: "https://example.com/a" } as never)).toBe(
      "https://example.com/a",
    );
    expect(entities.schema.fieldNames).toEqual(["label", "category", "status"]);
  });
});
