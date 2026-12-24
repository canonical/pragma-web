import {
  createMachineSource,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { describe, expect, it, vi } from "vitest";
import {
  createStoryProvider,
  drawPage,
  flushUpdates,
} from "../../../../testing/index.js";
import { createColumns } from "../../columns/index.js";
import "../DataViews/index.js";
import "./index.js";
import type { DataViewsChartWithTableProps } from "./types.js";

const columns = createColumns({
  collection: machineCollection,
  columns: [{ field: "name", header: "Host", rowHeader: true }],
});

const CHART: DataViewsChartWithTableProps["chartProps"] = {
  type: "bar",
  field: "status",
  label: "Machines by status",
};
const TABLE: DataViewsChartWithTableProps["tableProps"] = {
  columns,
  label: "Machines",
  selectable: true,
};

/** A source that counts how often it is asked, and a provider over it. */
const provide = () => {
  const source = createMachineSource();
  const execute = vi.fn(source.execute);
  const provider = createStoryProvider({
    source: () => ({ ...source, execute }),
    query: "page=1&size=5",
    facets: ["status"],
  });
  return { provider, execute };
};

/** What a page drew of the part, and how a test reaches into it. */
const read = (page: HTMLElement) => {
  const element = page.querySelector("ds-data-views-chart-with-table");
  const root = element?.shadowRoot;
  const inner = root?.querySelector("ds-renderer-switch")?.shadowRoot;
  if (root == null || inner == null) throw new Error("expected the part");
  return {
    root,
    inner,
    readShown: () =>
      inner.querySelector("section[data-renderer]")?.firstElementChild
        ?.localName,
    choose: (name: string) => {
      const button = [
        ...inner.querySelectorAll<HTMLElement>(".choice button"),
      ].find(({ textContent }) => textContent === name);
      if (button === undefined) throw new Error(`no choice offers ${name}`);
      button.click();
      flushUpdates(page);
    },
    findRowCheckbox: () => {
      const input = inner
        .querySelector("ds-data-views-table")
        ?.shadowRoot?.querySelector<HTMLInputElement>("tbody input");
      if (input == null) throw new Error("expected the table's checkbox");
      return input;
    },
  };
};

describe("ds-data-views-chart-with-table", () => {
  it("draws the chart first, behind a switch that offers it and its table in the root's words", () => {
    const { provider } = provide();
    const page = drawPage(
      html`<ds-data-views-chart-with-table
        .provider=${provider}
        .messages=${{ tableRenderer: "Rows" }}
        .chartProps=${CHART}
        .tableProps=${TABLE}
      ></ds-data-views-chart-with-table>`,
    );
    const { inner, readShown } = read(page);

    expect(readShown()).toBe("ds-data-views-chart");
    expect(
      [...inner.querySelectorAll(".choice button")].map(
        ({ textContent }) => textContent,
      ),
    ).toEqual(["Chart", "Rows"]);
    expect(inner.querySelector(".choice")?.getAttribute("aria-label")).toBe(
      "Show as",
    );
  });

  it("asks the source for nothing more as the reader chooses, and keeps the table's selection while the chart shows", () => {
    const { provider, execute } = provide();
    const page = drawPage(
      html`<ds-data-views-chart-with-table
        .provider=${provider}
        .chartProps=${CHART}
        .tableProps=${TABLE}
      ></ds-data-views-chart-with-table>`,
    );
    const { choose, findRowCheckbox, readShown } = read(page);
    expect(execute).toHaveBeenCalledTimes(1);

    choose("Table");
    expect(readShown()).toBe("ds-data-views-table");
    findRowCheckbox().click();
    flushUpdates(page);
    choose("Chart");
    expect(readShown()).toBe("ds-data-views-chart");
    choose("Table");

    expect(findRowCheckbox().checked).toBe(true);
    expect(provider.store.selection.state.get().ids.size).toBe(1);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("is the root of what it draws over its own provider, with one live region, and reads the root around it without one", () => {
    const own = read(
      drawPage(
        html`<ds-data-views-chart-with-table
          .provider=${provide().provider}
          .chartProps=${CHART}
          .tableProps=${TABLE}
        ></ds-data-views-chart-with-table>`,
      ),
    );
    expect(own.root.querySelectorAll(".ds.data-views-announcer")).toHaveLength(
      1,
    );
    own.choose("Table");
    // The table reads the part's root: it draws no region of its own.
    expect(
      own.inner
        .querySelector("ds-data-views-table")
        ?.shadowRoot?.querySelector(".ds.data-views-announcer"),
    ).toBeNull();

    const rooted = read(
      drawPage(
        html`<ds-data-views .provider=${provide().provider}
          ><ds-data-views-chart-with-table
            label="Show machines as"
            .chartProps=${CHART}
            .tableProps=${TABLE}
          ></ds-data-views-chart-with-table
        ></ds-data-views>`,
      ),
    );
    expect(rooted.root.querySelector(".ds.data-views-announcer")).toBeNull();
    expect(rooted.readShown()).toBe("ds-data-views-chart");
    expect(
      rooted.inner.querySelector(".choice")?.getAttribute("aria-label"),
    ).toBe("Show machines as");
  });

  it("waits for both parts' properties", () => {
    const page = drawPage(
      html`<ds-data-views-chart-with-table
        .provider=${provide().provider}
        .chartProps=${CHART}
      ></ds-data-views-chart-with-table>`,
    );

    expect(
      page
        .querySelector("ds-data-views-chart-with-table")
        ?.shadowRoot?.querySelector("ds-renderer-switch"),
    ).toBeNull();
  });
});
