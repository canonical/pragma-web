import {
  installResizeObserverStandIn,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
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

const oneColumn = createColumns({
  collection: machineCollection,
  columns: [{ field: "name" }],
});

const twoColumns = createColumns({
  collection: machineCollection,
  columns: [{ field: "name" }, { field: "status" }],
});

const readTracks = (table: HTMLElement): string =>
  table.style.getPropertyValue("--data-table-columns");

/** The least each track takes, as a browser lays them out in no more room. */
const readLeast = (table: HTMLElement): readonly number[] =>
  [...readTracks(table).matchAll(/([\d.]+)px(?:, [\d.]+(?:fr|px)\))?/g)].map(
    ([, px]) => Number(px),
  );

const findCells = (table: HTMLElement): readonly HTMLElement[] => [
  ...table.querySelectorAll<HTMLElement>(
    "thead .ds.data-table-select-all-cell, thead .ds.data-table-settings-cell",
  ),
];

/**
 * Lay the cells beside the columns out as a browser does where the page has
 * none of the design system's tokens: their own tracks are missing, so each
 * stands in a column's, which a declared track fills.
 */
const standInColumnTracks = (table: HTMLElement, room: number): void => {
  for (const cell of findCells(table)) {
    Object.defineProperty(cell, "offsetWidth", {
      get: () =>
        readTracks(table).includes("fr") ? room : (readLeast(table)[0] ?? 0),
    });
  }
};

describe("GeometryController", () => {
  let observer: ReturnType<typeof installResizeObserverStandIn>;
  beforeEach(() => {
    observer = installResizeObserverStandIn();
  });
  afterEach(() => observer.uninstall());

  const draw = (
    selectable = false,
    { shown = columns, settings = false } = {},
  ): HTMLTableElement => {
    const page = drawPage(
      html`<ds-data-views-table
        id="machines"
        label="Machines"
        ?selectable=${selectable}
        ?settings=${settings}
        .provider=${createStoryProvider()}
        .columns=${shown}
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

  it.each([
    { named: "one column, selectable", shown: oneColumn, settings: false },
    { named: "two columns, both cells", shown: twoColumns, settings: true },
  ])(
    "comes to rest where a cell beside the columns stands in a column's track: $named",
    ({ shown, settings }) => {
      const table = draw(true, { shown, settings });
      standInColumnTracks(table, 700);

      observer.resize(table, 700);
      flushUpdates(document.body);
      const atRest = readTracks(table);

      expect(atRest).not.toContain("fr");
      // The browser reports the cell again, as wide as the tracks left it.
      for (const cell of findCells(table)) {
        observer.resize(cell, cell.offsetWidth);
        flushUpdates(document.body);
        expect(readTracks(table)).toBe(atRest);
      }
    },
  );

  it("comes to rest where the page makes the table wider than its tracks", () => {
    const table = draw();
    const readWidth = () =>
      readLeast(table).reduce((total, px) => total + px, 1);
    Object.defineProperty(table, "clientWidth", { get: readWidth });
    const readStyle = globalThis.getComputedStyle;
    vi.spyOn(globalThis, "getComputedStyle").mockImplementation((element) =>
      element === table
        ? ({ width: `${readWidth()}px` } as CSSStyleDeclaration)
        : readStyle(element),
    );
    onTestFinished(() => {
      vi.restoreAllMocks();
    });

    const seen = [1, 2, 3, 4].map(() => {
      observer.resize(table, readWidth());
      flushUpdates(document.body);
      return readTracks(table);
    });

    expect(new Set(seen.slice(1)).size).toBe(1);
  });

  it("reserves a cell's room as it comes and gives it back as it goes", () => {
    const table = draw();
    const host = (table.getRootNode() as ShadowRoot).host as HTMLElement & {
      selectable: boolean;
    };
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(40);
    onTestFinished(() => {
      vi.restoreAllMocks();
    });
    observer.resize(table, 700);

    host.selectable = true;
    flushUpdates(document.body);
    const [cell] = findCells(table);
    if (cell === undefined) throw new Error("expected the select-all cell");
    expect(readTracks(table)).toBe("200px 460px");
    expect(observer.observing(cell)).toBe(1);

    host.selectable = false;
    flushUpdates(document.body);
    expect(readTracks(table)).toBe("200px 500px");
    expect(observer.observing(cell)).toBe(0);
  });

  it("follows a cell that is resized while the table is not", () => {
    const table = draw(true);
    observer.resize(table, 700);
    const [cell] = findCells(table);
    if (cell === undefined) throw new Error("expected the select-all cell");
    Object.defineProperty(cell, "offsetWidth", { value: 64 });

    observer.resize(cell, 64);
    flushUpdates(document.body);

    expect(readTracks(table)).toBe("200px 436px");
  });

  it("stays where it is scrolled as it is measured", () => {
    const table = draw();
    observer.resize(table, 700);
    table.scrollLeft = 120;
    // A browser clamps the scroll as it lays the shorter, declared tracks out.
    Object.defineProperty(table, "clientWidth", {
      get: () => {
        if (readTracks(table).includes("fr")) table.scrollLeft = 0;
        return 700;
      },
    });

    observer.resize(table, 650);

    expect(table.scrollLeft).toBe(120);
  });
});
