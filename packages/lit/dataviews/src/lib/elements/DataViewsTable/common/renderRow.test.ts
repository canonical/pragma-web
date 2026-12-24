import {
  type Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { describe, expect, it, vi } from "vitest";
import {
  createStoryProvider,
  drawTable,
  flushUpdates,
} from "../../../../../testing/index.js";
import createColumns from "../../../columns/createColumns.js";

const headed = createColumns({
  collection: machineCollection,
  columns: [{ field: "name", rowHeader: true }, { field: "status" }],
});

const plain = createColumns({
  collection: machineCollection,
  columns: [{ field: "name" }, { field: "status" }],
});

const readOwner = (machine: Machine): string => machine.owner;

describe("renderRow", () => {
  it("names a row by its header cell, and its checkbox after it", () => {
    const { root } = drawTable({
      provider: createStoryProvider(),
      columns: headed,
      selectable: true,
    });
    const row = root.querySelector("tbody tr");

    expect(row?.className).toBe("ds data-table-row");
    expect(
      root.getElementById(row?.getAttribute("aria-labelledby") ?? "")
        ?.textContent,
    ).toBe("alder.example.com");
    expect(row?.querySelector("input")?.getAttribute("aria-label")).toBe(
      "Select alder.example.com",
    );
  });

  it("names a row by the application's own label where it gives one", () => {
    const { root } = drawTable({
      provider: createStoryProvider(),
      columns: headed,
      selectable: true,
      getRowLabel: readOwner,
    });
    const row = root.querySelector("tbody tr");

    expect(row?.getAttribute("aria-label")).toBe("ex:ana");
    expect(row?.querySelector("input")?.getAttribute("aria-label")).toBe(
      "Select ex:ana",
    );
  });

  it("says whether it is selected, and follows the selection without being drawn again", () => {
    const cell = vi.fn(({ value }: { readonly value: string }) => value);
    const provider = createStoryProvider();
    const { page, root } = drawTable({
      provider,
      columns: createColumns({
        collection: machineCollection,
        columns: [{ field: "name", cell }],
      }),
      selectable: true,
    });
    const row = root.querySelector("tbody tr");
    const box = row?.querySelector("input");
    const drawn = cell.mock.calls.length;
    expect(row?.getAttribute("aria-selected")).toBe("false");

    provider.store.selection.add(["m-01"]);
    flushUpdates(page);

    expect(row?.getAttribute("aria-selected")).toBe("true");
    expect(box?.checked).toBe(true);
    expect(cell.mock.calls).toHaveLength(drawn);
  });

  it("selects its record as its checkbox is pressed", () => {
    const provider = createStoryProvider();
    const { root } = drawTable({ provider, columns: plain, selectable: true });

    root
      .querySelector<HTMLInputElement>("tbody tr:nth-child(2) input")
      ?.click();

    expect([...provider.store.selection.state.get().ids]).toEqual(["m-02"]);
  });

  it("has no selection cell, and says nothing of selection, where rows are not selected", () => {
    const { root } = drawTable({
      provider: createStoryProvider(),
      columns: plain,
    });
    const row = root.querySelector("tbody tr");

    expect(row?.querySelector("input")).toBeNull();
    expect(row?.hasAttribute("aria-selected")).toBe(false);
  });
});
