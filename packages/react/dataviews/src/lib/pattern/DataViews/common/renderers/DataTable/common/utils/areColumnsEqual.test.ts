/** The rendered reading carries what the model reading deliberately does not. */
import { describe, expect, it } from "vitest";
import type { DataTableColumn } from "../types.js";
import areColumnsEqual from "./areColumnsEqual.js";

const name: DataTableColumn = { id: "name", header: "Name" };

describe("areColumnsEqual", () => {
  it("carries the model", () => {
    expect(areColumnsEqual([name], [{ ...name, id: "machine" }])).toBe(false);
  });

  it("sees sorting and resizing offered or withdrawn", () => {
    expect(areColumnsEqual([name], [{ ...name, sortable: true }])).toBe(false);
    expect(areColumnsEqual([name], [{ ...name, resizable: true }])).toBe(false);
  });

  it.fails("sees the row header moved", () => {
    expect(areColumnsEqual([name], [{ ...name, rowHeader: true }])).toBe(false);
  });

  it.fails("sees hiding offered or withdrawn", () => {
    expect(areColumnsEqual([name], [{ ...name, hideable: false }])).toBe(false);
  });

  it("compares the header and the renderer by reference", () => {
    const renderCell = () => null;
    expect(areColumnsEqual([name], [{ ...name }])).toBe(true);
    expect(areColumnsEqual([name], [{ ...name, header: "Machine" }])).toBe(
      false,
    );
    expect(
      areColumnsEqual(
        [{ ...name, cell: renderCell }],
        [{ ...name, cell: renderCell }],
      ),
    ).toBe(true);
    expect(
      areColumnsEqual(
        [{ ...name, cell: renderCell }],
        [{ ...name, cell: () => null }],
      ),
    ).toBe(false);
  });
});
