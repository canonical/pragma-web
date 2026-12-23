import { describe, expect, it } from "vitest";
import readColumnField from "./readColumnField.js";

describe("readColumnField", () => {
  it("reads the column's field, or its id where it has none", () => {
    expect(readColumnField({ id: "label", field: "name" })).toBe("name");
    expect(readColumnField({ id: "name" })).toBe("name");
  });
});
