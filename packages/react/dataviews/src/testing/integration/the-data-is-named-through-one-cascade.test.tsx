/**
 * The data is named through one cascade: a part names a field by the
 * root's label, then the collection's, then the field's name, and the
 * records by the root's noun, then the collection's, then the message's own
 * word. A column's heading is its own `header`, then the field's label.
 */

import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
  type DataViewsLabels,
} from "@canonical/dataviews-core";
import {
  buildMachine,
  fakeAnnouncerClock,
  installPopoverStandIn,
  type Machine,
} from "@canonical/dataviews-core/testing";
import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type Kinded,
  readAnnouncements,
  renderAtRest,
  type TypedWorkload,
} from "../../../testing/index.js";
import { DataViewsQueryBar } from "../../lib/pattern/DataViews/common/controls/DataViewsQueryBar/index.js";
import {
  ConnectedDataCards,
  DataCards,
} from "../../lib/pattern/DataViews/common/renderers/DataCards/index.js";
import {
  ConnectedDataChart,
  DataChart,
} from "../../lib/pattern/DataViews/common/renderers/DataChart/index.js";
import { ConnectedDataChartWithTable } from "../../lib/pattern/DataViews/common/renderers/DataChartWithTable/index.js";
import {
  createColumns,
  DataTable,
} from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import {
  DataViews,
  DataViewsActionBar,
  DataViewsFilters,
  DataViewsPagination,
  DataViewsSortPanel,
  DataViewsTable,
} from "../../lib/pattern/DataViews/index.js";
import { PaginationBar } from "../../lib/subcomponent/PaginationBar/index.js";

const fields = [
  { field: "name", kind: "text", label: "Host" },
  {
    field: "status",
    kind: "choices",
    label: "State",
    options: ["running", "failed", "pending"],
    optionLabels: { running: "Running", failed: "Failed" },
  },
  { field: "cores", kind: "number", min: 0 },
] as const;

const labelled = createCollection({
  identify: (machine: Machine) => machine.id,
  noun: { singular: "machine", plural: "machines" },
  fields,
});

const unnamed = createCollection({
  identify: (machine: Machine) => machine.id,
  fields: [{ field: "name", kind: "text" }],
});

const ROWS = [
  buildMachine("m-1", "alpha", "running"),
  buildMachine("m-2", "beta", "failed"),
  buildMachine("m-3", "gamma", "running"),
];

const columns = createColumns({
  collection: labelled,
  columns: [
    { field: "name", sortable: true },
    { field: "status", header: "Health", sortable: true },
    { field: "cores" },
  ],
});

const workloads = createCollection({
  identify: (workload: TypedWorkload) => workload.id,
  discriminator: "type",
  fields: [
    {
      field: "type",
      kind: "choices",
      options: ["container", "virtual-machine"],
      optionLabels: { "virtual-machine": "Virtual machine" },
    },
    { field: "memory", kind: "number", appliesTo: ["virtual-machine"] },
  ],
});

const WORKLOADS: readonly TypedWorkload[] = [
  { id: "w-1", type: "virtual-machine", memory: 4 },
  { id: "w-2", type: "container" },
];

const workloadColumns = createColumns({
  collection: workloads,
  columns: [{ field: "type" }, { field: "memory" }],
});

const FRENCH: DataViewsLabels<typeof fields> = {
  noun: { singular: "machine", plural: "machines", gender: "feminine" },
  fields: { status: "État" },
  options: { status: { running: "En marche" } },
};

const kinds = createCollection({
  identify: (kinded: Kinded) => kinded.id,
  fields: [
    {
      field: "kind",
      kind: "choices",
      options: ["virtual-machine", "machine", "container", "box"],
      optionLabels: {
        "virtual-machine": "Virtual machine",
        machine: "Physical machine",
        container: "Linux container",
        box: "Container",
      },
    },
  ],
});

/** A query bar over kinds, beside a control to leave it for. */
const mountKinds = async () => {
  const provider = createDataViewsProvider({
    collection: kinds,
    source: createArraySource({
      collection: kinds,
      rows: [{ id: "k-1", kind: "machine" }],
    }),
  });
  await renderAtRest(
    <DataViews provider={provider}>
      <DataViewsQueryBar />
      <button type="button">Elsewhere</button>
    </DataViews>,
  );
  return provider;
};

const readOperands = (provider: Awaited<ReturnType<typeof mountKinds>>) =>
  provider.store.query.state.get().slice.filter.at(0)?.operands;

const pressEnter = () =>
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Value for kind" }), {
    key: "Enter",
  });

/** Start a clause on kind, take its first operator, and type a value. */
const typeValue = async (typed: string) => {
  const entry = screen.getByRole("combobox", { name: /^Filter / });
  act(() => entry.focus());
  fireEvent.change(entry, { target: { value: "kind" } });
  fireEvent.keyDown(entry, { key: "Enter" });
  const operator = await screen.findByRole("combobox", {
    name: "Operator for kind",
  });
  fireEvent.keyDown(operator, { key: "Enter" });
  const value = await screen.findByRole("combobox", { name: "Value for kind" });
  fireEvent.change(value, { target: { value: typed } });
};

const provideFaceted = () =>
  createDataViewsProvider({
    collection: labelled,
    source: createArraySource({ collection: labelled, rows: ROWS }),
    facets: ["status"],
  });

const provide = () =>
  createDataViewsProvider({
    collection: labelled,
    source: createArraySource({ collection: labelled, rows: ROWS }),
  });

// The query bar's suggestions open as popovers, which jsdom lacks.
let uninstallPopovers: () => void = () => {};
beforeAll(() => {
  uninstallPopovers = installPopoverStandIn();
});
afterAll(() => uninstallPopovers());

describe("the data is named through one cascade", () => {
  it("heads a column by its header, else by its field's label", async () => {
    await renderAtRest(
      <DataViews provider={provide()}>
        <DataViewsTable columns={columns} label="Machines" />
      </DataViews>,
    );
    const headings = screen
      .getAllByRole("columnheader")
      .map((heading) => heading.querySelector(".label")?.textContent);
    expect(headings).toEqual(
      expect.arrayContaining(["Host", "Health", "cores"]),
    );
  });

  it("shows each option by its label in a cell and in Filters", async () => {
    await renderAtRest(
      <DataViews provider={provide()}>
        <DataViewsFilters />
        <DataViewsTable columns={columns} label="Machines" />
      </DataViews>,
    );
    expect(screen.getAllByRole("cell", { name: "Running" })).toHaveLength(2);
    expect(screen.getByRole("cell", { name: "Failed" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Running" })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "pending" })).toBeVisible();
    expect(screen.getByRole("group", { name: /^State / })).toBeVisible();
  });

  it("names the records by the collection's noun", async () => {
    await renderAtRest(
      <DataViews provider={provide()}>
        <DataViewsQueryBar />
        <DataViewsTable
          columns={columns}
          label="Machines"
          selectable
          footer={<DataViewsPagination sizes={[2]} />}
        />
        <DataViewsActionBar />
      </DataViews>,
    );
    expect(
      screen.getByRole("combobox", { name: "Filter machines" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Select all displayed machines" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Machines per page")).toBeInTheDocument();
    expect(
      screen.getByText("Showing 1–3 out of 3 machines"),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select m-1" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select m-2" }));
    expect(
      screen.getByRole("button", { name: "Deselect 2 machines" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2 machines selected")).toBeInTheDocument();
  });

  it("names them items where nothing names them", async () => {
    const provider = createDataViewsProvider({
      collection: unnamed,
      source: createArraySource({ collection: unnamed, rows: [] }),
    });
    await renderAtRest(
      <DataViews provider={provider}>
        <DataViewsQueryBar />
      </DataViews>,
    );
    expect(
      screen.getByRole("combobox", { name: "Filter items" }),
    ).toBeInTheDocument();
  });

  it("lets the root's labels override the collection's", async () => {
    await renderAtRest(
      <DataViews provider={provide()} labels={FRENCH}>
        <DataViewsFilters />
        <DataViewsTable columns={columns} label="Machines" />
      </DataViews>,
    );
    expect(screen.getByRole("group", { name: /^État / })).toBeVisible();
    expect(screen.getAllByRole("cell", { name: "En marche" })).toHaveLength(2);
    // A column's own header still wins over every label.
    expect(screen.getByRole("columnheader", { name: /Health/ })).toBeVisible();
  });

  it("takes labels on a standalone table", async () => {
    await renderAtRest(
      <DataTable
        provider={provide()}
        columns={columns}
        label="Machines"
        labels={FRENCH}
        selectable
      />,
    );
    const table = screen.getByRole("table", { name: "Machines" });
    expect(
      within(table).getByRole("checkbox", {
        name: "Select all displayed machines",
      }),
    ).toBeInTheDocument();
    expect(
      within(table).getAllByRole("cell", { name: "En marche" }),
    ).toHaveLength(2);
  });

  it("lists the sort panel's terms by their fields' labels", async () => {
    const provider = provide();
    await renderAtRest(
      <DataViews provider={provider}>
        <DataViewsSortPanel />
      </DataViews>,
    );
    act(() => {
      provider.store.query.setSort([{ field: "status", direction: "asc" }]);
    });
    expect(screen.getByRole("region", { name: "Sort" })).toHaveTextContent(
      "State, ascending",
    );
  });

  it("says the noun where the query matches nothing", async () => {
    const provider = createDataViewsProvider({
      collection: labelled,
      source: createArraySource({
        collection: labelled,
        rows: ROWS,
        searchFields: ["name"],
      }),
      initialState: { query: "q=nothing" },
    });
    await renderAtRest(
      <DataViews provider={provider}>
        <DataViewsTable columns={columns} label="Machines" />
      </DataViews>,
    );
    expect(
      screen.getByText("No machines match this query."),
    ).toBeInTheDocument();
  });

  it("words a scoped column's types by their option labels", async () => {
    const provider = createDataViewsProvider({
      collection: workloads,
      source: createArraySource({ collection: workloads, rows: WORKLOADS }),
    });
    await renderAtRest(
      <DataTable
        provider={provider}
        columns={workloadColumns}
        label="Workloads"
      />,
    );
    expect(screen.getByText("Applies to Virtual machine")).toBeInTheDocument();
  });

  it("announces a header's sort by its field's label", async () => {
    await renderAtRest(
      <DataViews provider={provide()}>
        <DataViewsTable columns={columns} label="Machines" />
      </DataViews>,
    );
    fakeAnnouncerClock();
    fireEvent.click(screen.getByRole("button", { name: "Health" }));
    expect(await readAnnouncements()).toEqual(["Sorted by State, ascending."]);
  });

  it("heads and counts cards by the root's labels", async () => {
    await renderAtRest(
      <DataViews provider={provide()} labels={FRENCH}>
        <ConnectedDataCards
          fields={[{ id: "name" }, { id: "status" }]}
          title="name"
          label="Cards"
          selectable
        />
      </DataViews>,
    );
    expect(
      screen.getByRole("checkbox", { name: "Select all displayed machines" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("État").length).toBeGreaterThan(0);
    expect(screen.getAllByText("En marche").length).toBeGreaterThan(0);
  });

  it("names a card by its title's option label", async () => {
    await renderAtRest(
      <DataViews provider={provide()}>
        <ConnectedDataCards
          fields={[{ id: "status" }, { id: "name" }]}
          title="status"
          label="Cards"
          selectable
        />
      </DataViews>,
    );
    expect(
      screen.getAllByRole("checkbox", { name: "Select Running" }),
    ).toHaveLength(2);
    expect(
      screen.getByRole("checkbox", { name: "Select Failed" }),
    ).toBeInTheDocument();
  });

  it("captions a chart by its field's label and names each bar by its option", async () => {
    await renderAtRest(
      <DataViews provider={provideFaceted()}>
        <ConnectedDataChart type="bar" field="status" />
      </DataViews>,
    );
    expect(screen.getByRole("figure", { name: "State" })).toBeInTheDocument();
    expect(
      screen.getByRole("rowheader", { name: "Running" }),
    ).toBeInTheDocument();
  });

  it("hands a chart with its table the root's labels", async () => {
    await renderAtRest(
      <DataViews provider={provideFaceted()} labels={FRENCH}>
        <ConnectedDataChartWithTable
          chartProps={{ type: "bar", field: "status" }}
          tableProps={{ columns, label: "Machines" }}
        />
      </DataViews>,
    );
    expect(screen.getByRole("figure", { name: "État" })).toBeInTheDocument();
  });

  it("takes labels on a standalone bar, cards and chart", async () => {
    const hosts = { noun: { singular: "host", plural: "hosts" } };
    await renderAtRest(
      <>
        <PaginationBar provider={provide()} labels={hosts} />
        <DataCards
          provider={provide()}
          fields={[{ id: "name" }, { id: "status" }]}
          title="name"
          label="Cards"
          selectable
          labels={hosts}
        />
        <DataChart
          provider={provideFaceted()}
          type="bar"
          field="status"
          labels={FRENCH}
        />
      </>,
    );
    expect(screen.getByLabelText("Hosts per page")).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Select all displayed hosts" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("figure", { name: "État" })).toBeInTheDocument();
  });

  it("shows and speaks option labels in the query bar", async () => {
    const provider = createDataViewsProvider({
      collection: labelled,
      source: createArraySource({ collection: labelled, rows: ROWS }),
      initialState: { query: "status=running" },
    });
    await renderAtRest(
      <DataViews provider={provider}>
        <DataViewsQueryBar quickFilters={["status"]} />
      </DataViews>,
    );
    const bar = screen.getByRole("toolbar", { name: "Filter machines" });
    // The applied chip shows and speaks the option's label.
    expect(within(bar).getByText("Running")).toBeInTheDocument();
    expect(
      within(bar).getByRole("button", { name: /State is Running/ }),
    ).toBeInTheDocument();
    // The quick filter offers each option by its label.
    expect(screen.getAllByText("Failed").length).toBeGreaterThan(0);
    // Its value suggestions offer each option by its label too.
    fireEvent.click(within(bar).getByText("Running"));
    expect(
      await screen.findByRole("option", { hidden: true, name: /^Failed/ }),
    ).toBeInTheDocument();
  });

  it("applies a value typed whole and left by blur", async () => {
    const provider = await mountKinds();
    await typeValue("virtual-machine");
    fireEvent.blur(screen.getByRole("combobox", { name: "Value for kind" }), {
      relatedTarget: screen.getByRole("button", { name: "Elsewhere" }),
    });
    expect(readOperands(provider)).toEqual(["virtual-machine"]);
  });

  it("takes a value typed whole over an earlier option it is part of", async () => {
    const provider = await mountKinds();
    await typeValue("machine");
    pressEnter();
    pressEnter();
    expect(readOperands(provider)).toEqual(["machine"]);
  });

  it("takes the option a label names over one whose value it spells", async () => {
    const provider = await mountKinds();
    await typeValue("container");
    pressEnter();
    pressEnter();
    expect(readOperands(provider)).toEqual(["box"]);
  });
});
