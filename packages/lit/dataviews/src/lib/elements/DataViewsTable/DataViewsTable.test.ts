import {
  createPendingSource,
  machineCollection,
  workloadCollection,
} from "@canonical/dataviews-core/testing";
import { html, LitElement } from "lit";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createStoryProvider,
  drawPage,
  drawTable,
  flushUpdates,
} from "../../../../testing/index.js";
import createColumns from "../../columns/createColumns.js";
import DataViewsController from "../../controllers/DataViewsController.js";
import "../DataViews/index.js";
import "./index.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true },
    { field: "status" },
  ],
});

const fivePerPage = () => createStoryProvider({ query: "page=1&size=5" });

describe("ds-data-views-table", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("draws one inner root with React's class around a native table that is its part", () => {
    const { element, root } = drawTable({ provider: fivePerPage(), columns });
    const inner = [...root.children].filter(
      ({ localName }) => localName !== "style",
    );
    const table = root.querySelector("table");

    expect(inner).toHaveLength(1);
    expect(inner[0]?.className).toBe("ds data-table");
    expect(table?.parentElement).toBe(inner[0]);
    expect(table?.className).toBe("table dense");
    expect(table?.getAttribute("part")).toBe("table");
    expect(table?.getAttribute("aria-label")).toBe("Machines");
    expect(element.hasAttribute("class")).toBe(false);
  });

  it("shows the records of the page, a row each, under their headings", () => {
    const { root, readRows } = drawTable({ provider: fivePerPage(), columns });

    expect(
      [...root.querySelectorAll("thead th")].map(
        (th) => th.querySelector(".label")?.textContent,
      ),
    ).toEqual(["Host", "Status"]);
    expect(readRows()).toHaveLength(5);
    expect(readRows()[0]).toEqual(["alder.example.com", "running"]);
  });

  it("is busy, and says it is loading, while its first answer is on its way", () => {
    const { root } = drawTable({
      provider: createStoryProvider({ source: createPendingSource }),
      columns,
    });

    expect(root.querySelector("table")?.getAttribute("aria-busy")).toBe("true");
    expect(root.querySelector("tbody")?.textContent).toContain("Loading…");
  });

  it("throws as it draws without a label", () => {
    expect(() =>
      drawTable({ provider: fivePerPage(), columns, label: "" }),
    ).toThrow("<ds-data-views-table> requires a label");
  });

  it("throws over a list createColumns did not make, a copy of its list included", () => {
    expect(() =>
      drawTable({
        provider: fivePerPage(),
        // A template checks no property: a copy compiles there.
        columns: [...columns] as unknown as typeof columns,
      }),
    ).toThrow();
  });

  it("throws over columns declared for another collection", () => {
    expect(() =>
      drawTable({
        provider: fivePerPage(),
        columns: createColumns({
          collection: workloadCollection,
          columns: [{ field: "name" }],
        }),
      }),
    ).toThrow();
  });

  it("throws with settings and no id, and draws the settings cell with one", () => {
    const draw = (id: string | undefined) =>
      drawPage(
        html`<ds-data-views-table
          id=${id ?? ""}
          label="Machines"
          settings
          .provider=${fivePerPage()}
          .columns=${columns}
        ></ds-data-views-table>`,
      );

    expect(() => draw(undefined)).toThrow(
      "<ds-data-views-table> takes an id with settings",
    );
    expect(
      draw("machines")
        .querySelector("ds-data-views-table")
        ?.shadowRoot?.querySelector(
          'th[data-control="settings"] > ds-data-table-settings-menu',
        ),
    ).not.toBeNull();
  });

  it("waits while its columns are undefined, and draws once it has them", () => {
    const { page, element, root } = drawTable({
      provider: fivePerPage(),
      columns: undefined,
    });
    expect(root.querySelector("table")).toBeNull();

    element.columns = columns;
    flushUpdates(page);

    expect(root.querySelector("table")).not.toBeNull();
  });

  it("draws the root's provider where it is given none, and its own where it is", () => {
    const own = createStoryProvider({ query: "page=1&size=2" });
    const page = drawPage(
      html`<ds-data-views .provider=${fivePerPage()}
        ><ds-data-views-table
          id="rooted"
          label="Rooted"
          .columns=${columns}
        ></ds-data-views-table
        ><ds-data-views-table
          id="own"
          label="Own"
          .provider=${own}
          .columns=${columns}
        ></ds-data-views-table
      ></ds-data-views>`,
    );
    const count = (id: string) =>
      page.querySelector(`#${id}`)?.shadowRoot?.querySelectorAll("tbody tr")
        .length;

    expect(count("rooted")).toBe(5);
    expect(count("own")).toBe(2);
  });

  it("speaks through a live region of its own over its own provider, and has none inside a root", () => {
    const { root } = drawTable({ provider: fivePerPage(), columns });
    const page = drawPage(
      html`<ds-data-views .provider=${fivePerPage()}
        ><ds-data-views-table label="Machines" .columns=${columns}></ds-data-views-table
      ></ds-data-views>`,
    );

    expect(root.querySelector("[aria-live]")).not.toBeNull();
    expect(
      page
        .querySelector("ds-data-views-table")
        ?.shadowRoot?.querySelector("[aria-live]"),
    ).toBeNull();
  });

  it("is the root of what its cells draw: an element in a cell reads the table's own provider", () => {
    class CellCount extends LitElement {
      readonly dataViews = new DataViewsController(this, machineCollection);
    }
    customElements.define("test-cell-count", CellCount);
    const own = fivePerPage();
    const page = drawPage(
      html`<ds-data-views .provider=${createStoryProvider()}
        ><ds-data-views-table
          label="Machines"
          .provider=${own}
          .columns=${createColumns({
            collection: machineCollection,
            columns: [
              {
                id: "count",
                header: "Count",
                cell: () => html`<test-cell-count></test-cell-count>`,
              },
            ],
          })}
        ></ds-data-views-table
      ></ds-data-views>`,
    );

    const cell = page
      .querySelector("ds-data-views-table")
      ?.shadowRoot?.querySelector<CellCount>("test-cell-count");

    expect(cell?.dataViews.scope?.store).toBe(own.store);
  });

  it("is a tab stop itself while nothing in it is one", () => {
    const { root } = drawTable({
      provider: fivePerPage(),
      columns: createColumns({
        collection: machineCollection,
        columns: [{ field: "name" }],
      }),
    });

    expect(root.querySelector("table")?.getAttribute("tabindex")).toBe("0");
  });

  it("empties, and says so once, when it is moved out of every root", async () => {
    vi.useFakeTimers();
    const said = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const page = drawPage(
      html`<ds-data-views .provider=${fivePerPage()}
        ><ds-data-views-table label="Machines" .columns=${columns}></ds-data-views-table
      ></ds-data-views>`,
    );
    const table = page.querySelector("ds-data-views-table");
    if (table === null) throw new Error("expected the table");

    page.append(table);
    flushUpdates(page);
    await vi.runAllTimersAsync();

    expect(table.shadowRoot?.querySelector("table")).toBeNull();
    expect(said).toHaveBeenCalledTimes(1);
  });
});
