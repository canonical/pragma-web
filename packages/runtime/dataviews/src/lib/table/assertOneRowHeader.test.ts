import { describe, expect, it } from "vitest";
import assertOneRowHeader from "./assertOneRowHeader.js";

describe("assertOneRowHeader", () => {
  it("takes one row header, or none", () => {
    expect(() => assertOneRowHeader([])).not.toThrow();
    expect(() =>
      assertOneRowHeader([
        { id: "name", rowHeader: true },
        { id: "cores", rowHeader: false },
      ]),
    ).not.toThrow();
  });

  it("throws for two, naming both", () => {
    expect(() =>
      assertOneRowHeader([
        { id: "name", rowHeader: true },
        { id: "cores", rowHeader: true },
      ]),
    ).toThrow('columns "name" and "cores" each head the row; a row has one');
  });
});
