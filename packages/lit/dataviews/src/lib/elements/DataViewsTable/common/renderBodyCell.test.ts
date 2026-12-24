import {
  createArraySource,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import {
  machineCollection,
  storyWorkloads,
  workloadCollection,
} from "@canonical/dataviews-core/testing";
import { html, nothing } from "lit";
import { map } from "lit/directives/map.js";
import { describe, expect, it, vi } from "vitest";
import {
  createStoryProvider,
  drawPage,
  drawTable,
} from "../../../../../testing/index.js";
import createColumns from "../../../columns/createColumns.js";
import observe from "../../../directives/observe.js";

describe("renderBodyCell", () => {
  it("writes a field's value as text, and heads a row with a row header", () => {
    const { root } = drawTable({
      provider: createStoryProvider(),
      columns: createColumns({
        collection: machineCollection,
        columns: [{ field: "name", rowHeader: true }, { field: "cores" }],
      }),
    });
    const [header, cores] = root.querySelectorAll("tbody tr:first-child > *");

    expect(header?.localName).toBe("th");
    expect(header?.getAttribute("scope")).toBe("row");
    expect(header?.className).toBe("ds data-table-body-cell row-header");
    expect(cores?.localName).toBe("td");
    expect(cores?.className).toBe("ds data-table-body-cell");
    expect(cores?.textContent).toBe("4");
  });

  it("hands a cell function its value, its record, and what names its row and column", () => {
    const cell = vi.fn(() => "drawn");
    drawTable({
      provider: createStoryProvider(),
      columns: createColumns({
        collection: machineCollection,
        columns: [{ field: "name", id: "host", cell }],
      }),
    });

    expect(cell.mock.calls[0]).toEqual([
      expect.objectContaining({
        value: "alder.example.com",
        record: expect.objectContaining({ id: "m-01", owner: "ex:ana" }),
        applicability: "applies",
        rowId: "m-01",
        columnId: "host",
        selected: expect.objectContaining({ get: expect.any(Function) }),
      }),
    ]);
  });

  it("draws what a cell returns: a template, text, a node, a list, or nothing at all", () => {
    const node = document.createElement("mark");
    node.textContent = "node";
    const { readRows } = drawTable({
      provider: createStoryProvider({ query: "page=1&size=1" }),
      columns: createColumns({
        collection: machineCollection,
        columns: [
          { id: "a", header: "A", cell: () => html`<b>template</b>` },
          { id: "b", header: "B", cell: () => "text" },
          { id: "c", header: "C", cell: () => node },
          {
            id: "d",
            header: "D",
            cell: () => map("ab", (one) => html`<i>${one}</i>`),
          },
          { id: "e", header: "E", cell: () => nothing },
          { id: "f", header: "F", cell: () => null },
          { id: "g", header: "G", cell: () => undefined },
        ],
      }),
    });

    expect(readRows()[0]).toEqual([
      "template",
      "text",
      "node",
      "ab",
      "",
      "",
      "",
    ]);
  });

  it("writes a row's selection in the one place a cell binds to it", () => {
    const provider = createStoryProvider({ query: "page=1&size=1" });
    const { root } = drawTable({
      provider,
      columns: createColumns({
        collection: machineCollection,
        columns: [
          {
            field: "name",
            cell: ({ value, selected }) =>
              html`<span data-selected=${observe(selected, String)}>${value}</span>`,
          },
        ],
      }),
    });
    const span = root.querySelector("tbody span");
    expect(span?.getAttribute("data-selected")).toBe("false");

    provider.store.selection.add(["m-01"]);

    expect(span?.getAttribute("data-selected")).toBe("true");
    expect(root.querySelector("tbody span")).toBe(span);
  });

  it("lets the page that holds the table style a part a cell names", () => {
    const page = drawPage(
      html`<ds-data-views-table
        label="Machines"
        .provider=${createStoryProvider({ query: "page=1&size=1" })}
        .columns=${createColumns({
          collection: machineCollection,
          columns: [
            {
              field: "status",
              cell: ({ value }) => html`<span part="status">${value}</span>`,
            },
          ],
        })}
      ></ds-data-views-table>`,
    );

    expect(
      page
        .querySelector("ds-data-views-table")
        ?.shadowRoot?.querySelector('[part~="status"]')?.textContent,
    ).toBe("running");
  });

  it("draws a dash, read as not applicable, where a field does not apply to a record", () => {
    const { root } = drawTable({
      provider: createDataViewsProvider({
        collection: workloadCollection,
        source: createArraySource({
          rows: storyWorkloads,
          collection: workloadCollection,
        }),
      }),
      columns: createColumns({
        collection: workloadCollection,
        columns: [{ field: "name" }, { field: "image" }, { field: "cores" }],
      }),
      label: "Instances",
    });
    const dash = root.querySelector(".ds.data-views-not-applicable");

    expect(dash?.querySelector('[aria-hidden="true"]')?.textContent).toBe("—");
    expect(dash?.querySelector(".ds.assistive-text")?.textContent).toBe(
      "Not applicable",
    );
  });
});
