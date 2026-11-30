import { describe, expect, it } from "vitest";
import assertOneRowHeader from "./assertOneRowHeader.js";

describe("assertOneRowHeader", () => {
  it("finds the one row header, or none", () => {
    const name = { id: "name", rowHeader: true };
    expect(assertOneRowHeader([name, { id: "status" }])).toBe(name);
    expect(assertOneRowHeader([{ id: "status" }])).toBeUndefined();
  });

  it("throws for two row headers, naming both", () => {
    expect(() =>
      assertOneRowHeader([
        { id: "name", rowHeader: true },
        { id: "status", rowHeader: true },
      ]),
    ).toThrow('columns "name" and "status" each head the row; a row has one');
  });
});
