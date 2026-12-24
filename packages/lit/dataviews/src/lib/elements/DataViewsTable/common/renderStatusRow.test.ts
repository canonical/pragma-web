import {
  createEmptySource,
  createPendingSource,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawTable,
} from "../../../../../testing/index.js";
import createColumns from "../../../columns/createColumns.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [{ field: "name" }, { field: "status" }],
});

describe("renderStatusRow", () => {
  it("says an outcome that ends a wait in a status region, across every column", () => {
    const { root } = drawTable({
      provider: createStoryProvider({ source: createEmptySource }),
      columns,
      selectable: true,
    });
    const row = root.querySelector("tbody tr");

    expect(row?.className).toBe("ds data-table-status-row");
    expect(row?.getAttribute("data-status")).toBe("no-data");
    expect(row?.querySelector("td.cell")?.getAttribute("colspan")).toBe("3");
    expect(row?.querySelector('[role="status"]')?.textContent).toBe(
      "There is nothing here yet.",
    );
  });

  it("says a state that only passes outside any status region", () => {
    const { root } = drawTable({
      provider: createStoryProvider({ source: createPendingSource }),
      columns,
    });
    const row = root.querySelector("tbody tr");

    expect(row?.getAttribute("data-status")).toBe("pending");
    expect(row?.querySelector('[role="status"]')).toBeNull();
    expect(row?.textContent).toContain("Loading…");
  });

  it("says the application's own words where it gives some", () => {
    const { root } = drawTable({
      provider: createStoryProvider({ source: createEmptySource }),
      columns,
      renderStatus: ({ status }) => html`<b>No machines (${status})</b>`,
    });

    expect(root.querySelector('tbody [role="status"] > b')?.textContent).toBe(
      "No machines (no-data)",
    );
  });
});
