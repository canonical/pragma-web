/**
 * The virtualized body's contract: a bounded range of rows mounted from the
 * whole window, logical positions and counts across the gaps, the row
 * holding focus kept mounted, and a scroll that corrects itself when rows
 * above the viewport change height.
 *
 * jsdom lays nothing out, so the viewport's height, its scroll position
 * and every row's measured size are the test's to set.
 */

import { readProviderHost } from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  buildPage,
  createMachineProvider,
  type Machine,
  type MachineFields,
  type ManualSource,
  machines,
  type MachineProvider as Provider,
} from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { type ReactElement, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deliverRows, elementAt } from "../../../../../testing/index.js";
import type { DisplayFieldCellProps } from "../../../common/index.js";
import { createColumns } from "../../../pattern/DataViews/common/renderers/DataTable/index.js";
import {
  DataViewsTable,
  type DataViewsTableProps,
} from "../../../pattern/DataViews/common/renderers/DataViewsTable/index.js";
import virtualizeRows from "../../virtualizeRows.js";

/** `count` machines from `m-<from>`, each named `host-<n>`. */
const buildMachines = (count: number, from = 0): Machine[] =>
  Array.from({ length: count }, (_, position) =>
    buildMachine(`m-${from + position}`, `host-${from + position}`),
  );

const columns = createColumns({
  collection: machines,
  columns: [
    { field: "name", header: "Name", resizable: true },
    { field: "status", header: "Status" },
  ],
});

/** Rows placed at 10px until measured; the viewport shows 100px. */
const virtualization = virtualizeRows({ estimatedRowHeight: 10 });

/** A ResizeObserver the test drives: it keeps what it observes. */
class FakeResizeObserver {
  static live: FakeResizeObserver[] = [];
  readonly observed = new Set<Element>();
  readonly #callback: ResizeObserverCallback;
  constructor(callback: ResizeObserverCallback) {
    this.#callback = callback;
    FakeResizeObserver.live.push(this);
  }
  observe(target: Element): void {
    this.observed.add(target);
  }
  unobserve(target: Element): void {
    this.observed.delete(target);
  }
  disconnect(): void {
    this.observed.clear();
  }
  /** Report each element's border-box height, all at one width. */
  report(sizes: readonly (readonly [Element, number])[], width: number): void {
    for (const [target] of sizes) {
      if (!this.observed.has(target)) {
        throw new Error("reported an element nobody observes");
      }
    }
    this.#callback(
      sizes.map(([target, height]) => ({
        target,
        borderBoxSize: [{ blockSize: height, inlineSize: width }],
      })) as unknown as ResizeObserverEntry[],
      this as unknown as ResizeObserver,
    );
  }
  /** Report elements with no box at all, as an engine may for a detached one. */
  reportNoBox(targets: readonly Element[]): void {
    this.#callback(
      targets.map((target) => ({
        target,
        borderBoxSize: [],
      })) as unknown as ResizeObserverEntry[],
      this as unknown as ResizeObserver,
    );
  }
}

/** The observer measuring the rows. */
const findRowObserver = (): FakeResizeObserver => {
  const observer = FakeResizeObserver.live.find((candidate) =>
    [...candidate.observed].some((element) => element.tagName === "TR"),
  );
  if (observer === undefined) {
    throw new Error("no observer is measuring rows");
  }
  return observer;
};

/** Every height reported, for a page to add up as the browser would. */
const reported = new WeakMap<Element, number>();

/** Report sizes through the observer measuring the rows. */
const report = (
  sizes: readonly (readonly [Element, number])[],
  width = 400,
): void => {
  for (const [element, height] of sizes) {
    reported.set(element, height);
  }
  const observer = findRowObserver();
  act(() => {
    observer.report(sizes, width);
  });
};

/**
 * Deliver these rows for the source's live request. A request already
 * settled takes a later delivery as an external change to the same query,
 * which the provider republishes under a fresh identity.
 */
const load = (
  source: ManualSource<Machine>,
  rows: readonly Machine[],
): void => {
  act(() => {
    source.readLatest().deliver({ status: "succeeded", page: buildPage(rows) });
  });
};

/** Fail the source's live request. */
const fail = (source: ManualSource<Machine>, reason: string): void => {
  act(() => {
    source.readLatest().deliver({
      status: "failed",
      failure: { reason, cause: null, transient: null },
    });
  });
};

/**
 * Feed rows to a provider nothing observes yet, as a server or a host that
 * already holds them would: its first observer then asks for nothing.
 */
const preload = (provider: Provider, rows: readonly Machine[]): void => {
  const host = readProviderHost(provider);
  host.complete(host.refresh(), deliverRows(rows));
};

/** Give a table a scroll position the test can set, starting at the top. */
const makeScrollable = (table: HTMLElement): HTMLElement => {
  Object.defineProperty(table, "scrollTop", {
    value: 0,
    writable: true,
    configurable: true,
  });
  return table;
};

/** A virtualized table over `rows`, delivered by hand, scrolled to the top. */
const renderVirtualizedTable = (
  rows: readonly Machine[] = buildMachines(1000),
  props: Partial<
    Omit<
      DataViewsTableProps<MachineFields, Machine>,
      "provider" | "messages" | "labels"
    >
  > = {},
  wrap: (table: ReactElement) => ReactElement = (table) => table,
) => {
  const { provider, source } = createMachineProvider();
  const view = render(
    wrap(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={columns}
        label="Machines"
        virtualization={virtualization}
        {...props}
      />,
    ),
  );
  load(source, rows);
  return {
    provider,
    source,
    view,
    table: makeScrollable(screen.getByRole("table", { name: "Machines" })),
  };
};

/**
 * Hold a table's scroll within its page, as a browser does, however the
 * page changes under it: its gaps and its mounted rows, each at the height
 * last reported for it, or 10px.
 */
const bindPageBounds = (table: HTMLElement): void => {
  let top = 0;
  const clampToPage = (value: number): number => {
    const page =
      listGapHeights(table)
        .map((gap) => Number.parseFloat(gap))
        .reduce((total, height) => total + height, 0) +
      [...table.querySelectorAll(".ds.data-table-body > tr")]
        .map((row) => reported.get(row) ?? 10)
        .reduce((total, height) => total + height, 0);
    return Math.max(0, Math.min(value, page - 100));
  };
  Object.defineProperty(table, "scrollTop", {
    configurable: true,
    get: () => clampToPage(top),
    set: (value: number) => {
      top = clampToPage(value);
    },
  });
};

const scrollTo = (table: HTMLElement, top: number): void => {
  act(() => {
    table.scrollTop = top;
    fireEvent.scroll(table);
  });
};

/** The hosts of the mounted rows, in order. */
const listMountedHosts = (scope: HTMLElement = document.body): string[] =>
  within(scope)
    .getAllByRole("row")
    .slice(1)
    .map(
      (row) => row.querySelector(".ds.data-table-body-cell")?.textContent ?? "",
    );

/**
 * The heights of the gaps, in order: the body's top padding, the top margin
 * of each later run's first row, and the body's bottom padding.
 */
const listGapHeights = (table: HTMLElement): string[] => {
  const body = table.querySelector<HTMLElement>(".ds.data-table-body");
  if (body === null) {
    return [];
  }
  return [
    body.style.paddingBlockStart,
    ...Array.from(
      body.children,
      (row) => (row as HTMLElement).style.marginBlockStart,
    ),
    body.style.paddingBlockEnd,
  ].filter((gap) => gap !== "");
};

/** The table's body row group. */
const getBody = (table: HTMLElement): HTMLElement => {
  const body = table.querySelector<HTMLElement>(".ds.data-table-body");
  if (body === null) {
    throw new Error("the table has no body");
  }
  return body;
};

/** The row showing one host. */
const getRow = (host: string): HTMLElement => {
  const row = screen.getByText(host).closest<HTMLElement>("tr");
  if (row === null) {
    throw new Error(`no row shows ${host}`);
  }
  return row;
};

beforeEach(() => {
  FakeResizeObserver.live = [];
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  // The table's viewport shows 100px; nothing else has a height.
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
    function (this: HTMLElement) {
      return this.tagName === "TABLE" ? 100 : 0;
    },
  );
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("virtualized DataViewsTable", () => {
  it("mounts the rows in view and a few past each edge, not the whole window", () => {
    const { table } = renderVirtualizedTable();
    expect(listMountedHosts()).toEqual(
      buildMachines(15).map((row) => row.name),
    );
    expect(listGapHeights(table)).toEqual(["9850px"]);
  });

  it("counts every row and places each mounted one in logical order", () => {
    const { table } = renderVirtualizedTable();
    expect(table).toHaveAttribute("aria-rowcount", "1001");
    const [header, first] = screen.getAllByRole("row");
    expect(header).toHaveAttribute("aria-rowindex", "1");
    expect(first).toHaveAttribute("aria-rowindex", "2");
    scrollTo(table, 5000);
    expect(getRow("host-500")).toHaveAttribute("aria-rowindex", "502");
  });

  it("moves the mounted rows with the scroll", () => {
    const { table } = renderVirtualizedTable();
    scrollTo(table, 5000);
    expect(listMountedHosts()).toEqual(
      buildMachines(19, 496).map((row) => row.name),
    );
    expect(listGapHeights(table)).toEqual(["4960px", "4850px"]);
  });

  it("shows its rows beneath the header, which the viewport keeps in view", () => {
    // A 24px header above a 100px body: the rows in view are the same.
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.tagName === "TABLE" ? 124 : 0;
      },
    );
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.classList.contains("data-table-body") ? 24 : 0;
      },
    );
    const { table } = renderVirtualizedTable();
    expect(listMountedHosts()).toEqual(
      buildMachines(15).map((row) => row.name),
    );
    scrollTo(table, 5000);
    expect(listMountedHosts()).toEqual(
      buildMachines(19, 496).map((row) => row.name),
    );
  });

  it("draws its body by its own class, its trailing gap as padding", () => {
    const { table } = renderVirtualizedTable();
    const body = table.querySelector<HTMLElement>(":scope > tbody");
    expect(body?.className).toBe("ds data-table-body");
    expect(body?.style.paddingBlockEnd).not.toBe("");
  });

  it("ends on the last row, with no gap after it", () => {
    const { table } = renderVirtualizedTable();
    scrollTo(table, 9900);
    expect(getRow("host-999")).toHaveAttribute("aria-rowindex", "1001");
    expect(listGapHeights(table)).toEqual(["9860px"]);
    expect(table.querySelector(".ds.data-table-body")?.lastElementChild).toBe(
      getRow("host-999"),
    );
  });

  it("renders nothing for a scroll that keeps the same rows mounted", () => {
    let renders = 0;
    const Counted = ({ value }: DisplayFieldCellProps) => {
      renders += 1;
      return <>{String(value)}</>;
    };
    const { table } = renderVirtualizedTable(buildMachines(1000), {
      columns: createColumns({
        collection: machines,
        columns: [{ field: "name", header: "Name", cell: Counted }],
      }),
    });
    scrollTo(table, 5000);
    renders = 0;
    scrollTo(table, 5003);
    expect(renders).toBe(0);
    // Ten rows further on, ten rows enter and only they render.
    scrollTo(table, 5100);
    expect(renders).toBe(10);
  });

  describe("focus", () => {
    it("keeps the row holding focus mounted, with its neighbours, wherever the viewport goes", () => {
      const { table } = renderVirtualizedTable(buildMachines(1000), {
        selectable: true,
      });
      const checkbox = screen.getByRole("checkbox", { name: "Select m-3" });
      act(() => {
        checkbox.focus();
      });
      scrollTo(table, 5000);
      expect(checkbox).toBeInTheDocument();
      expect(document.activeElement).toBe(checkbox);
      expect(listMountedHosts().slice(0, 3)).toEqual([
        "host-2",
        "host-3",
        "host-4",
      ]);
      expect(getRow("host-3")).toHaveAttribute("aria-rowindex", "5");
      expect(listGapHeights(table)).toEqual(["20px", "4910px", "4850px"]);
    });

    it("holds its gaps as the body's padding and a row's margin, not as rows", () => {
      const { table } = renderVirtualizedTable(buildMachines(1000), {
        selectable: true,
      });
      act(() => {
        screen.getByRole("checkbox", { name: "Select m-3" }).focus();
      });
      scrollTo(table, 5000);
      expect(table.querySelector(".ds.data-table-gap")).toBeNull();
      const body = table.querySelector<HTMLElement>(".ds.data-table-body");
      expect(body?.style.paddingBlockStart).toBe("20px");
      expect(body?.style.paddingBlockEnd).toBe("4850px");
      const margined = Array.from(
        body?.children ?? [],
        (row) => (row as HTMLElement).style.marginBlockStart,
      ).filter((margin) => margin !== "");
      expect(margined).toEqual(["4910px"]);
    });

    it("renders only the entering rows' cells while focus splits the range", () => {
      let renders = 0;
      const Counted = ({ value }: DisplayFieldCellProps) => {
        renders += 1;
        return <>{String(value)}</>;
      };
      const { table } = renderVirtualizedTable(buildMachines(1000), {
        selectable: true,
        columns: createColumns({
          collection: machines,
          columns: [{ field: "name", header: "Name", cell: Counted }],
        }),
      });
      act(() => {
        screen.getByRole("checkbox", { name: "Select m-3" }).focus();
      });
      scrollTo(table, 5000);
      renders = 0;
      scrollTo(table, 5100);
      expect(renders).toBe(10);
    });

    it("follows focus from one row to the next", () => {
      const { table } = renderVirtualizedTable(buildMachines(1000), {
        selectable: true,
      });
      act(() => {
        screen.getByRole("checkbox", { name: "Select m-3" }).focus();
      });
      act(() => {
        screen.getByRole("checkbox", { name: "Select m-4" }).focus();
      });
      scrollTo(table, 5000);
      expect(listMountedHosts().slice(0, 3)).toEqual([
        "host-3",
        "host-4",
        "host-5",
      ]);
    });

    it("keeps a row that already holds focus when a new range mounts it", () => {
      const { provider, table, view } = renderVirtualizedTable(
        buildMachines(1000),
        {
          selectable: true,
        },
      );
      act(() => {
        screen.getByRole("checkbox", { name: "Select m-3" }).focus();
      });
      view.rerender(
        <DataViewsTable
          id="t"
          provider={provider}
          columns={columns}
          label="Machines"
          selectable
          virtualization={virtualizeRows({ estimatedRowHeight: 20 })}
        />,
      );
      scrollTo(table, 10_000);
      expect(
        screen.getByRole("checkbox", { name: "Select m-3" }),
      ).toBeInTheDocument();
    });

    it("keeps its own row mounted when focus lands in a table inside a cell", () => {
      const Nested = ({ value }: DisplayFieldCellProps) => (
        <table>
          <tbody>
            <tr>
              <td>
                <button type="button">{`Open ${String(value)}`}</button>
              </td>
            </tr>
          </tbody>
        </table>
      );
      const { table } = renderVirtualizedTable(buildMachines(1000), {
        columns: createColumns({
          collection: machines,
          columns: [{ field: "name", header: "Name", cell: Nested }],
        }),
      });
      const button = screen.getByRole("button", { name: "Open host-3" });
      act(() => {
        button.focus();
      });
      scrollTo(table, 5000);
      expect(button).toBeInTheDocument();
    });

    it("ignores focus that lands on no row", () => {
      const { table } = renderVirtualizedTable(buildMachines(1000), {
        selectable: true,
      });
      const group = table.querySelector<HTMLElement>(".ds.data-table-body");
      if (group === null) {
        throw new Error("no body row group");
      }
      fireEvent.focus(group);
      scrollTo(table, 5000);
      expect(listMountedHosts()).toEqual(
        buildMachines(19, 496).map((row) => row.name),
      );
    });

    it("lets the row go once focus leaves the table", () => {
      const { table } = renderVirtualizedTable(buildMachines(1000), {
        selectable: true,
      });
      const outside = document.createElement("button");
      document.body.append(outside);
      act(() => {
        screen.getByRole("checkbox", { name: "Select m-3" }).focus();
      });
      scrollTo(table, 5000);
      act(() => {
        outside.focus();
      });
      expect(screen.queryByRole("checkbox", { name: "Select m-3" })).toBeNull();
      outside.remove();
    });

    it("keeps the row while focus is only away with the window", () => {
      const { table } = renderVirtualizedTable(buildMachines(1000), {
        selectable: true,
      });
      const checkbox = screen.getByRole("checkbox", { name: "Select m-3" });
      act(() => {
        checkbox.focus();
      });
      scrollTo(table, 5000);
      vi.mocked(document.hasFocus).mockReturnValue(false);
      act(() => {
        checkbox.blur();
      });
      expect(checkbox).toBeInTheDocument();
    });
  });

  describe("measurement", () => {
    it("scrolls by what a row above the viewport grew, so the view holds still", () => {
      const { table } = renderVirtualizedTable();
      scrollTo(table, 5000);
      report([
        [getRow("host-497"), 30],
        [getRow("host-505"), 30],
        [table, 100],
      ]);
      expect(table.scrollTop).toBe(5020);
    });

    it("ignores a report that carries no box", () => {
      const { table } = renderVirtualizedTable();
      report([[getRow("host-1"), 30]]);
      const grown = table.scrollHeight;
      act(() => {
        findRowObserver().reportNoBox([getRow("host-1")]);
      });
      expect(table.scrollHeight).toBe(grown);
    });

    it("forgets the heights of rows not mounted when the rows' width changes", () => {
      const { table } = renderVirtualizedTable();
      report(buildMachines(5).map((row) => [getRow(row.name), 20] as const));
      scrollTo(table, 5000);
      report(
        listMountedHosts().map((host) => [getRow(host), 10] as const),
        500,
      );
      // The five rows at the top are back to their estimate: the view
      // moves up by the 50px they had grown.
      expect(table.scrollTop).toBe(4950);
      expect(listGapHeights(table).at(0)).toBe("4910px");
    });

    it("mounts more rows when the viewport grows", () => {
      const { table } = renderVirtualizedTable();
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
        function (this: HTMLElement) {
          return this.tagName === "TABLE" ? 200 : 0;
        },
      );
      report([[table, 200]]);
      expect(listMountedHosts()).toHaveLength(25);
    });

    it("observes only the rows it has mounted, however far it scrolls", () => {
      const { table } = renderVirtualizedTable();
      for (let top = 0; top <= 9000; top += 1000) {
        scrollTo(table, top);
      }
      // The mounted rows and the viewport itself, nothing that has left.
      expect(findRowObserver().observed.size).toBe(
        listMountedHosts().length + 1,
      );
    });

    it("forgets the heights of rows not mounted when a column is resized", () => {
      const { table } = renderVirtualizedTable();
      report(buildMachines(5).map((row) => [getRow(row.name), 20] as const));
      scrollTo(table, 5000);
      // New tracks re-wrap cells, whatever the rows' own width does.
      fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });
      expect(table.scrollTop).toBe(4950);
    });

    it("holds the view at the bottom when forgotten heights grow the page", () => {
      const { table } = renderVirtualizedTable();
      bindPageBounds(table);
      report(buildMachines(5).map((row) => [getRow(row.name), 5] as const));
      // The very end of the page: 10,000px less 25, less the viewport.
      scrollTo(table, 9875);
      // A new width forgets the five short rows, far above: the page grows
      // by 25px and the view moves with its rows, past the page's old end.
      report(
        listMountedHosts().map((host) => [getRow(host), 10] as const),
        500,
      );
      expect(table.scrollTop).toBe(9900);
    });

    it("holds the view at the bottom when forgotten heights shrink the page", () => {
      const { table } = renderVirtualizedTable();
      bindPageBounds(table);
      report(buildMachines(5).map((row) => [getRow(row.name), 20] as const));
      // The very end of the page: 10,000px and 50, less the viewport.
      scrollTo(table, 9950);
      report(
        listMountedHosts().map((host) => [getRow(host), 10] as const),
        500,
      );
      // 50px up with its rows, which is the new end: not 50px past it.
      expect(table.scrollTop).toBe(9900);
    });

    it("holds the view at the bottom when forgotten heights grow some rows and shrink others", () => {
      const { table } = renderVirtualizedTable();
      bindPageBounds(table);
      // Forgetting them: two rows 10px shorter, three 5px taller, net -5.
      report([
        [getRow("host-0"), 20],
        [getRow("host-1"), 20],
        [getRow("host-2"), 5],
        [getRow("host-3"), 5],
        [getRow("host-4"), 5],
      ]);
      scrollTo(table, 9905);
      report(
        listMountedHosts().map((host) => [getRow(host), 10] as const),
        500,
      );
      expect(table.scrollTop).toBe(9900);
    });

    it("holds the view when a row grows in the batch that forgets heights", () => {
      const { table } = renderVirtualizedTable();
      bindPageBounds(table);
      report(buildMachines(5).map((row) => [getRow(row.name), 5] as const));
      scrollTo(table, 9875);
      // The five short rows forgotten (+25) and host-987 above the anchor
      // measured 10px taller (+10), in one report.
      report(
        listMountedHosts().map(
          (host) => [getRow(host), host === "host-987" ? 20 : 10] as const,
        ),
        500,
      );
      expect(table.scrollTop).toBe(9910);
    });

    it("holds the view at the bottom when a mounted row above it shrinks", () => {
      const { table } = renderVirtualizedTable();
      bindPageBounds(table);
      scrollTo(table, 9900);
      report([[getRow("host-987"), 5]]);
      expect(table.scrollTop).toBe(9895);
    });

    it("holds the view at the bottom when rows above it leave", () => {
      const rows = buildMachines(1000);
      const { source, table } = renderVirtualizedTable(rows);
      bindPageBounds(table);
      scrollTo(table, 9900);
      load(source, rows.slice(5));
      expect(table.scrollTop).toBe(9850);
    });

    it("places a viewport that grew in the batch that forgot heights", () => {
      const { table } = renderVirtualizedTable();
      report(buildMachines(5).map((row) => [getRow(row.name), 5] as const));
      scrollTo(table, 5000);
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
        function (this: HTMLElement) {
          return this.tagName === "TABLE" ? 200 : 0;
        },
      );
      report(
        [
          ...listMountedHosts().map((host) => [getRow(host), 10] as const),
          [table, 200],
        ],
        500,
      );
      // Twenty rows in view, one partly, and four past each edge.
      expect(table.scrollTop).toBe(5025);
      expect(listMountedHosts()).toHaveLength(29);
    });

    it("holds the view at the bottom when a column resize grows the page", () => {
      const { table } = renderVirtualizedTable();
      bindPageBounds(table);
      report(buildMachines(5).map((row) => [getRow(row.name), 5] as const));
      scrollTo(table, 9875);
      fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });
      expect(table.scrollTop).toBe(9900);
    });

    it("forgets the height of a row whose record was replaced", () => {
      const rows = buildMachines(1000);
      const { source, table } = renderVirtualizedTable(rows);
      report(buildMachines(5).map((row) => [getRow(row.name), 20] as const));
      scrollTo(table, 5000);
      load(
        source,
        rows.map((row) =>
          row.id === "m-2" ? { ...row, name: "renamed" } : row,
        ),
      );
      expect(table.scrollTop).toBe(4990);
    });

    it("is busy until each mounted row is measured", () => {
      const { table } = renderVirtualizedTable();
      const body = getBody(table);
      expect(body).toHaveAttribute("aria-busy", "true");
      const [first, ...rest] = listMountedHosts();
      if (first === undefined) {
        throw new Error("no row is mounted");
      }
      report(rest.map((host) => [getRow(host), 10] as const));
      expect(body).toHaveAttribute("aria-busy", "true");
      // Busy clears with the last measurement.
      report([[getRow(first), 10]]);
      expect(body).toHaveAttribute("aria-busy", "false");
    });

    it("is busy again for the rows a scroll mounts", () => {
      const { table } = renderVirtualizedTable();
      const body = getBody(table);
      report(listMountedHosts().map((host) => [getRow(host), 10] as const));
      scrollTo(table, 5000);
      expect(body).toHaveAttribute("aria-busy", "true");
      report(listMountedHosts().map((host) => [getRow(host), 10] as const));
      expect(body).toHaveAttribute("aria-busy", "false");
    });

    it("is not busy once a correction lands", () => {
      const { table } = renderVirtualizedTable();
      report(buildMachines(5).map((row) => [getRow(row.name), 20] as const));
      scrollTo(table, 5000);
      report(
        listMountedHosts().map((host) => [getRow(host), 10] as const),
        500,
      );
      expect(table.scrollTop).toBe(4950);
      expect(getBody(table)).toHaveAttribute("aria-busy", "false");
    });

    it("is never busy where nothing can measure", () => {
      vi.stubGlobal("ResizeObserver", undefined);
      const { table } = renderVirtualizedTable();
      expect(getBody(table)).toHaveAttribute("aria-busy", "false");
    });
  });

  describe("new entries", () => {
    it("keeps the view on its rows when rows arrive above them", () => {
      const rows = buildMachines(1000);
      const { source, table } = renderVirtualizedTable(rows);
      scrollTo(table, 5000);
      load(source, [...buildMachines(5, 1000), ...rows]);
      expect(table.scrollTop).toBe(5050);
      expect(getRow("host-500")).toHaveAttribute("aria-rowindex", "507");
      // The correction is made once: the same rows again move nothing.
      load(source, [...buildMachines(5, 1000), ...rows]);
      expect(table.scrollTop).toBe(5050);
    });

    it("shows rows arriving at the very top rather than scrolling past them", () => {
      const rows = buildMachines(1000);
      const { source, table } = renderVirtualizedTable(rows);
      load(source, [...buildMachines(5, 1000), ...rows]);
      expect(table.scrollTop).toBe(0);
      expect(listMountedHosts().at(0)).toBe("host-1000");
    });

    it("counts and places a stale status among the rows it stands above", () => {
      const { provider, source, table } = renderVirtualizedTable();
      act(() => {
        provider.store.query.setSearch("host-1");
      });
      fail(source, "unreachable");
      expect(table).toHaveAttribute("aria-rowcount", "1002");
      const [, status, first] = screen.getAllByRole("row");
      expect(status).toHaveAttribute("aria-rowindex", "2");
      expect(first).toHaveAttribute("aria-rowindex", "3");
    });

    it("renders an unchanged status once, however often the table renders", () => {
      const renderStatus = vi.fn(() => "Not current");
      const { provider, source, table, view } = renderVirtualizedTable(
        buildMachines(1000),
        {
          renderStatus,
        },
      );
      act(() => {
        provider.store.query.setSearch("host-1");
      });
      fail(source, "unreachable");
      const calls = renderStatus.mock.calls.length;
      view.rerender(
        <DataViewsTable
          id="t"
          provider={provider}
          columns={columns}
          label="Machines"
          virtualization={virtualization}
          renderStatus={renderStatus}
        />,
      );
      scrollTo(table, 3);
      expect(renderStatus).toHaveBeenCalledTimes(calls);
    });
  });

  it("selects every displayed row from the header, mounted or not", () => {
    const { provider } = renderVirtualizedTable(buildMachines(1000), {
      selectable: true,
    });
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Select all displayed items" }),
    );
    expect(provider.store.selection.state.get().ids.size).toBe(1000);
  });

  it("resizes a column across the rows it mounts", () => {
    const { table } = renderVirtualizedTable();
    const tracks = table.style.getPropertyValue("--data-table-columns");
    fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });
    expect(table.style.getPropertyValue("--data-table-columns")).not.toBe(
      tracks,
    );
  });

  it("keeps each table's own range, whatever descriptor they share", () => {
    const { provider: first } = createMachineProvider({
      rows: buildMachines(1000),
    });
    const { provider: second } = createMachineProvider({
      rows: buildMachines(1000),
    });
    render(
      <>
        <DataViewsTable
          id="t"
          provider={first}
          columns={columns}
          label="First"
          virtualization={virtualization}
        />
        <DataViewsTable
          id="t"
          provider={second}
          columns={columns}
          label="Second"
          virtualization={virtualization}
        />
      </>,
    );
    const tables = screen.getAllByRole("table").map(makeScrollable);
    const one = elementAt(tables, 0);
    const two = elementAt(tables, 1);
    scrollTo(one, 5000);
    expect(listMountedHosts(one)).toContain("host-500");
    expect(listMountedHosts(two).at(0)).toBe("host-0");
  });

  it("virtualizes by its estimates where nothing can measure", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    renderVirtualizedTable();
    expect(listMountedHosts()).toHaveLength(15);
  });

  it("keeps its range, focus and anchor through StrictMode's double mount", () => {
    const { table } = renderVirtualizedTable(
      buildMachines(1000),
      { selectable: true },
      (element) => <StrictMode>{element}</StrictMode>,
    );
    expect(listMountedHosts()).toHaveLength(15);
    act(() => {
      screen.getByRole("checkbox", { name: "Select m-3" }).focus();
    });
    scrollTo(table, 5000);
    expect(document.activeElement).toBe(
      screen.getByRole("checkbox", { name: "Select m-3" }),
    );
    report([[getRow("host-497"), 30]]);
    expect(table.scrollTop).toBe(5020);
  });

  it("measures the rows it mounted before a double mount remounted it", () => {
    // The rows are there before the first mount, as a host that already
    // holds them would have it.
    const { provider } = createMachineProvider();
    preload(provider, buildMachines(1000));
    render(
      <StrictMode>
        <DataViewsTable
          id="t"
          provider={provider}
          columns={columns}
          label="Machines"
          virtualization={virtualization}
        />
      </StrictMode>,
    );
    const table = makeScrollable(screen.getByRole("table"));
    report([[getRow("host-2"), 30]]);
    scrollTo(table, 5000);
    // host-2 measured 20px taller, so the rows in view start two rows
    // earlier than the estimates alone would put them.
    expect(listMountedHosts().at(0)).toBe("host-494");
  });

  it("starts a new range when the estimate changes", () => {
    const { provider, view } = renderVirtualizedTable();
    view.rerender(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={columns}
        label="Machines"
        virtualization={virtualizeRows({ estimatedRowHeight: 20 })}
      />,
    );
    expect(listMountedHosts()).toHaveLength(10);
  });

  it("leaves nothing observing or listening once unmounted", () => {
    const added = vi.spyOn(EventTarget.prototype, "addEventListener");
    const removed = vi.spyOn(EventTarget.prototype, "removeEventListener");
    const { table, view } = renderVirtualizedTable();
    const ours = added.mock.calls.flatMap(([type, listener], call) => {
      const target = added.mock.contexts.at(call);
      return type === "scroll" &&
        target instanceof Node &&
        (target === table || table.contains(target))
        ? [{ target, type, listener }]
        : [];
    });
    expect(ours.length).toBeGreaterThan(0);
    view.unmount();
    for (const { target, type, listener } of ours) {
      expect(
        removed.mock.calls.some(
          ([removedType, removedListener], call) =>
            removed.mock.contexts.at(call) === target &&
            removedType === type &&
            removedListener === listener,
        ),
      ).toBe(true);
    }
    expect(
      FakeResizeObserver.live.every((observer) => observer.observed.size === 0),
    ).toBe(true);
  });

  it("hydrates the server's whole window without a mismatch, then narrows it", async () => {
    const errors = vi.spyOn(console, "error");
    // The server holds the rows before it renders; nothing observes the
    // provider there, and the client's first observer finds nothing pending.
    const { provider, source } = createMachineProvider();
    preload(provider, buildMachines(100));
    const table = (
      <DataViewsTable
        id="t"
        provider={provider}
        columns={columns}
        label="Machines"
        virtualization={virtualization}
      />
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(table);
    document.body.append(container);
    expect(container.querySelectorAll("tr")).toHaveLength(101);
    const root = await act(async () => hydrateRoot(container, table));
    expect(errors).not.toHaveBeenCalled();
    // The hydrated table observes the provider: the server's rows stay on
    // screen, ready, while the source, live for the first time on the
    // client, is taken up under the request they answer — no new request,
    // so the table never turns busy.
    expect(source.calls).toHaveLength(1);
    expect(source.readLatest().request.requestId).toBe(
      provider.store.result.state.get().outcome.provenance?.requestId,
    );
    expect(provider.store.result.state.get().outcome.status).toBe("ready");
    expect(container.querySelectorAll("tr")).toHaveLength(16);
    // A row hydrated from the server's markup is measured like any other.
    const hydrated = container.querySelector('[aria-rowindex="4"]');
    if (hydrated === null) {
      throw new Error("no hydrated row");
    }
    report([[hydrated, 30]]);
    act(() => {
      root.unmount();
    });
    container.remove();
  });
});
