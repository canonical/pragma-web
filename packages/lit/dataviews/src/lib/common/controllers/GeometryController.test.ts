import {
  installResizeObserverStandIn,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import createColumns from "../../columns/createColumns.js";
import "../../elements/DataViewsTable/index.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", sizing: { kind: "fixed", px: 200 } },
    { field: "status", sizing: { kind: "flex", weight: 1, minPx: 100 } },
  ],
});

describe("GeometryController", () => {
  let observer: ReturnType<typeof installResizeObserverStandIn>;
  beforeEach(() => {
    observer = installResizeObserverStandIn();
  });
  afterEach(() => observer.uninstall());

  const draw = (selectable = false): HTMLTableElement => {
    const page = drawPage(
      html`<ds-data-views-table
        label="Machines"
        ?selectable=${selectable}
        .provider=${createStoryProvider()}
        .columns=${columns}
      ></ds-data-views-table>`,
    );
    const table = page
      .querySelector("ds-data-views-table")
      ?.shadowRoot?.querySelector("table");
    if (table == null) throw new Error("expected the table");
    return table;
  };

  it("writes the columns' tracks on the table, the declared ones first", () => {
    expect(draw().style.getPropertyValue("--data-table-columns")).toContain(
      "200px",
    );
  });

  it("shares the table's measured width among its columns", () => {
    const table = draw();

    observer.resize(table, 700);
    flushUpdates(document.body);

    expect(table.style.getPropertyValue("--data-table-columns")).toBe(
      "200px 500px",
    );
  });

  it("keeps the room of a header cell that is no column, found by its class", () => {
    const table = draw(true);
    const cell = table.querySelector("thead .ds.data-table-select-all-cell");
    if (cell === null) throw new Error("expected the select-all cell");
    Object.defineProperty(cell, "offsetWidth", { value: 40 });

    observer.resize(table, 700);
    flushUpdates(document.body);

    expect(cell.getAttributeNames().sort()).toEqual(["class", "scope"]);
    expect(table.style.getPropertyValue("--data-table-columns")).toBe(
      "200px 460px",
    );
  });
});
