import { describe, expect, it } from "vitest";
import type { DataTableColumn } from "../types.js";
import pinRowHeader from "./pinRowHeader.js";

describe("pinRowHeader", () => {
  it("keeps the list where no column heads the rows", () => {
    const columns: readonly DataTableColumn[] = [{ id: "name" }];
    expect(pinRowHeader(columns)).toBe(columns);
  });

  it("reads the row header as never hidden", () => {
    const [name, status] = pinRowHeader([
      { id: "name", rowHeader: true, hideable: true },
      { id: "status" },
    ]);
    expect(name?.hideable).toBe(false);
    expect(status?.hideable).toBeUndefined();
  });

  it("throws for two row headers, naming both", () => {
    expect(() =>
      pinRowHeader([
        { id: "name", rowHeader: true },
        { id: "status", rowHeader: true },
      ]),
    ).toThrow('columns "name" and "status" each head the row; a row has one');
  });
});
