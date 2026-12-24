import { createArraySource } from "@canonical/dataviews-core";
import {
  installResizeObserverStandIn,
  type Machine,
  machineCollection,
  storyMachines,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../testing/index.js";
import { createColumns } from "../../index.js";
import "../elements/DataViewsTable/index.js";
import virtualizeRows from "./virtualizeRows.js";

const ROW = 24;
const VIEWPORT = 240;

/** Two hundred machines, each one of the story's under a number of its own. */
const fleet: readonly Machine[] = Array.from({ length: 200 }, (_, at) => ({
  ...(storyMachines[at % storyMachines.length] as Machine),
  id: `v-${at}`,
  name: `host-${at}`,
}));

const columns = createColumns({
  collection: machineCollection,
  columns: [{ field: "name", header: "Host", rowHeader: true }],
});

describe("a table given virtualizeRows", () => {
  let observer: ReturnType<typeof installResizeObserverStandIn>;
  beforeEach(() => {
    observer = installResizeObserverStandIn();
  });
  afterEach(() => observer.uninstall());

  const draw = (
    virtualization = virtualizeRows({ estimatedRowHeight: ROW }),
  ) => {
    const page = drawPage(
      html`<ds-data-views-table
        label="Machines"
        .provider=${createStoryProvider({
          source: () =>
            createArraySource({ rows: fleet, collection: machineCollection }),
          query: "page=1&size=200",
        })}
        .columns=${columns}
        .virtualization=${virtualization}
      ></ds-data-views-table>`,
    );
    const element = page.querySelector("ds-data-views-table");
    const table = element?.shadowRoot?.querySelector("table");
    const body = table?.querySelector("tbody");
    if (element == null || table == null || body == null) {
      throw new Error("expected the table");
    }
    // jsdom lays nothing out: the viewport shows ten rows.
    Object.defineProperty(table, "clientHeight", { value: VIEWPORT });
    const settle = async () => {
      await new Promise((done) => setTimeout(done));
      flushUpdates(page);
    };
    const listRows = () => [
      ...body.querySelectorAll<HTMLElement>(":scope > tr"),
    ];
    /**
     * Report every mounted row's height, as the platform does once a frame,
     * until no row waits to be measured.
     */
    const measure = () => {
      for (let frame = 0; frame < 5; frame += 1) {
        for (const row of listRows()) {
          observer.resize(row, 600, ROW);
        }
        observer.resize(table, 600, VIEWPORT);
        flushUpdates(page);
      }
    };
    return { page, element, table, body, settle, listRows, measure };
  };

  it("mounts only the rows near its viewport, and says how many there are", async () => {
    const { table, body, settle, listRows, measure } = draw();
    await settle();
    measure();

    expect(table.className).toBe("table dense bounded");
    expect(table.getAttribute("aria-rowcount")).toBe("201");
    expect(table.querySelector("thead tr")?.getAttribute("aria-rowindex")).toBe(
      "1",
    );
    expect(listRows().length).toBeGreaterThan(0);
    expect(listRows().length).toBeLessThan(60);
    expect(listRows()[0]?.getAttribute("aria-rowindex")).toBe("2");
    expect(body.getAttribute("aria-busy")).toBe("false");
    expect(Number.parseFloat(body.style.paddingBlockEnd)).toBeGreaterThan(
      100 * ROW,
    );
  });

  it("mounts the rows the viewport scrolls to, each at its place among them all", async () => {
    const { table, body, settle, listRows, measure } = draw();
    await settle();
    measure();

    table.scrollTop = 100 * ROW;
    table.dispatchEvent(new Event("scroll"));
    await settle();
    measure();

    const places = listRows().map((row) =>
      Number(row.getAttribute("aria-rowindex")),
    );
    expect(places).toContain(102);
    expect(places).not.toContain(2);
    expect(Number.parseFloat(body.style.paddingBlockStart)).toBeGreaterThan(0);
  });

  it("keeps the row that holds the focus mounted wherever the viewport goes", async () => {
    const { table, settle, listRows, measure } = draw();
    await settle();
    measure();
    const [first] = listRows();
    first?.setAttribute("tabindex", "0");
    first?.focus();

    table.scrollTop = 150 * ROW;
    table.dispatchEvent(new Event("scroll"));
    await settle();
    measure();

    expect(first?.isConnected).toBe(true);
    expect(listRows()[0]).toBe(first);
    // The rows left out between it and the viewport are the next run's margin.
    expect(
      listRows().some(
        (row) => Number.parseFloat(row.style.marginBlockStart) > 0,
      ),
    ).toBe(true);
  });

  it("draws every row again once the table is given no descriptor", async () => {
    const { page, element, table, settle, listRows } = draw();
    await settle();
    const observed = observer.observing(table);

    element.virtualization = undefined;
    flushUpdates(page);

    expect(listRows()).toHaveLength(200);
    expect(table.className).toBe("table dense");
    expect(table.hasAttribute("aria-rowcount")).toBe(false);
    // The body's own observer is gone: the table's geometry keeps its own.
    expect(observer.observing(table)).toBe(observed - 1);
  });
});
