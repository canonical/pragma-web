import { machineCollection } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawTable,
} from "../../../../../testing/index.js";
import createColumns from "../../../columns/createColumns.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [{ field: "name" }],
});

describe("renderSelectAllCell", () => {
  const draw = () => {
    const provider = createStoryProvider({ query: "page=1&size=5" });
    const table = drawTable({ provider, columns, selectable: true });
    const box = table.root.querySelector<HTMLInputElement>(
      "thead .ds.data-table-select-all-cell > input",
    );
    if (box === null) throw new Error("expected the checkbox");
    return { ...table, provider, box };
  };

  it("is the design system's checkbox, named for the rows on the page", () => {
    const { box } = draw();

    expect(box.className).toBe("ds form-checkbox");
    expect(box.getAttribute("aria-label")).toBe(
      "Select all displayed machines",
    );
    expect(box.disabled).toBe(false);
  });

  it("is mixed while some rows of the page are selected, and checked once all are", () => {
    const { provider, box } = draw();

    provider.store.selection.add(["m-02"]);
    expect(box.indeterminate).toBe(true);
    expect(box.checked).toBe(false);

    provider.store.selection.add(["m-01", "m-03", "m-04", "m-05"]);
    expect(box.indeterminate).toBe(false);
    expect(box.checked).toBe(true);
  });

  it("selects the rows of the page, and leaves a row of another page alone", () => {
    const { provider, box } = draw();
    provider.store.selection.add(["m-09"]);

    box.click();
    expect([...provider.store.selection.state.get().ids].sort()).toEqual([
      "m-01",
      "m-02",
      "m-03",
      "m-04",
      "m-05",
      "m-09",
    ]);

    box.click();
    expect([...provider.store.selection.state.get().ids]).toEqual(["m-09"]);
  });
});
