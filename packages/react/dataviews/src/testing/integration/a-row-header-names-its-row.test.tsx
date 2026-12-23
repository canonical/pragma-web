/**
 * A row header names its row: the one column declared `rowHeader` renders
 * its cell as `<th scope="row">`, the row is named by that cell, and the
 * row's checkbox is named by its text unless `getRowLabel` names the row.
 * The header is never hidden, and a table has at most one.
 */

import {
  createArraySource,
  createCollection,
  createDataViewsProvider,
} from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  createMachineProvider,
  installResizeObserverStandIn,
  type Machine,
  machines,
} from "@canonical/dataviews-core/testing";
import { render, screen } from "@testing-library/react";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import {
  deliverRows,
  expectNoAxeViolations,
  type HostedWorkload,
  renderAtRest,
} from "../../../testing/index.js";
import {
  createColumns,
  DataTable,
  type DataTableColumn,
} from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import {
  DataViews,
  DataViewsTable,
} from "../../lib/pattern/DataViews/index.js";
import { DataTableSettingsMenu } from "../../lib/subcomponent/DataTableSettingsMenu/index.js";
import { virtualizeRows } from "../../lib/virtualization/index.js";

const ROWS = [
  buildMachine("m-1", "alpha"),
  buildMachine("m-2", "beta", "failed"),
  buildMachine("m-3", " ", "failed"),
];

const columns = createColumns({
  collection: machines,
  columns: [
    { field: "status", header: "Status" },
    { field: "name", header: "Host", rowHeader: true },
    { field: "cores", header: "Cores" },
  ],
});

/** The table over the fixture rows, standalone. */
const renderTable = (
  props: {
    readonly getRowLabel?: (row: Machine, rowId: string) => string;
  } = {},
) => {
  const { provider } = createMachineProvider({ rows: ROWS });
  return {
    provider,
    ...render(
      <DataTable
        provider={provider}
        columns={columns}
        label="Machines"
        selectable
        {...props}
      />,
    ),
  };
};

describe("a row header names its row", () => {
  it("draws the header's cell as a th scoped to its row", () => {
    renderTable();
    const headers = screen.getAllByRole("rowheader");
    expect(headers.map((header) => header.textContent)).toEqual([
      "alpha",
      "beta",
      " ",
    ]);
    for (const header of headers) {
      expect(header.tagName).toBe("TH");
      expect(header).toHaveAttribute("scope", "row");
    }
  });

  it("draws it in the server's markup", () => {
    const { provider } = createMachineProvider();
    const host = readProviderHost(provider);
    host.complete(host.refresh(), deliverRows(ROWS));
    const markup = renderToString(
      <DataTable provider={provider} columns={columns} label="Machines" />,
    );
    expect(markup).toContain('scope="row"');
  });

  it("hydrates the server's row headers, each row still named by its own", async () => {
    const errors = vi.spyOn(console, "error");
    onTestFinished(() => errors.mockRestore());
    const serve = () => {
      const { provider } = createMachineProvider();
      const host = readProviderHost(provider);
      host.complete(host.refresh(), deliverRows(ROWS));
      return provider;
    };
    const composeTable = (provider: ReturnType<typeof serve>) => (
      <DataTable provider={provider} columns={columns} label="Machines" />
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(composeTable(serve()));
    document.body.append(container);
    onTestFinished(() => container.remove());
    const root = await act(async () =>
      hydrateRoot(container, composeTable(serve())),
    );
    onTestFinished(() => act(() => root.unmount()));
    expect(errors).not.toHaveBeenCalled();
    // The two rows with header text point at it; the blank one is named
    // by its identity.
    const rows = container.querySelectorAll("tbody tr[aria-labelledby]");
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      const header = row.querySelector('th[scope="row"]');
      expect(header?.id).toBe(row.getAttribute("aria-labelledby"));
    }
    expect(container.querySelector('tr[aria-label="m-3"]')).not.toBeNull();
  });

  it("keeps each virtualized row's header and name", () => {
    const standIn = installResizeObserverStandIn();
    onTestFinished(() => standIn.uninstall());
    const { provider } = createMachineProvider({ rows: ROWS });
    render(
      <DataTable
        provider={provider}
        columns={columns}
        label="Machines"
        virtualization={virtualizeRows({ estimatedRowHeight: 20 })}
      />,
    );
    const headers = screen.getAllByRole("rowheader");
    expect(headers.length).toBeGreaterThan(0);
    for (const header of headers.filter((cell) => cell.textContent?.trim())) {
      expect(header.closest("tr")).toHaveAttribute(
        "aria-labelledby",
        header.id,
      );
    }
  });

  it("names each row by its header", () => {
    renderTable();
    expect(screen.getByRole("row", { name: "alpha" })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: "beta" })).toBeInTheDocument();
    // A blank header names nothing: the identity names the row.
    expect(screen.getByRole("row", { name: "m-3" })).toBeInTheDocument();
  });

  it("names a checkbox by the header's text, else by the identity", () => {
    renderTable();
    expect(
      screen.getByRole("checkbox", { name: "Select alpha" }),
    ).toBeInTheDocument();
    // A blank header names nothing, so the row's identity does.
    expect(
      screen.getByRole("checkbox", { name: "Select m-3" }),
    ).toBeInTheDocument();
  });

  it("names a checkbox by the identity where the header does not apply", async () => {
    const workloads = createCollection({
      identify: (workload: HostedWorkload) => workload.id,
      discriminator: "type",
      fields: [
        { field: "type", kind: "choices", options: ["container", "vm"] },
        { field: "host", kind: "text", appliesTo: ["vm"] },
      ],
    });
    const provider = createDataViewsProvider({
      collection: workloads,
      source: createArraySource({
        collection: workloads,
        // The source wrote a host where the field does not apply.
        rows: [
          { id: "w-1", type: "vm", host: "alpha" },
          { id: "w-2", type: "container", host: "stray" },
        ],
      }),
    });
    await renderAtRest(
      <DataTable
        provider={provider}
        columns={createColumns({
          collection: workloads,
          columns: [{ field: "host", rowHeader: true }, { field: "type" }],
        })}
        label="Workloads"
        selectable
      />,
    );
    expect(
      screen.getByRole("checkbox", { name: "Select alpha" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Select w-2" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("row", { name: "w-2" })).toBeInTheDocument();
  });

  it("names a checkbox by a number its header shows", () => {
    const { provider } = createMachineProvider({ rows: ROWS });
    render(
      <DataTable
        provider={provider}
        columns={createColumns({
          collection: machines,
          columns: [{ field: "cores", rowHeader: true }, { field: "name" }],
        })}
        label="Machines"
        selectable
      />,
    );
    expect(screen.getAllByRole("checkbox", { name: "Select 4" })).toHaveLength(
      3,
    );
  });

  it("lets getRowLabel name the checkbox over the header", () => {
    renderTable({ getRowLabel: (row) => `machine ${row.id}` });
    expect(
      screen.getByRole("checkbox", { name: "Select machine m-1" }),
    ).toBeInTheDocument();
  });

  it("lets getRowLabel name the row over the header", () => {
    renderTable({ getRowLabel: (row) => `machine ${row.id}` });
    const row = screen.getByRole("row", { name: "machine m-1" });
    expect(row).not.toHaveAttribute("aria-labelledby");
  });

  it("names a row by its text, as its checkbox, where the header draws its own cell", () => {
    const { provider } = createMachineProvider({ rows: ROWS });
    render(
      <DataTable
        provider={provider}
        columns={createColumns({
          collection: machines,
          columns: [
            {
              field: "name",
              rowHeader: true,
              cell: ({ value }) => <a href="#host">Open {String(value)}</a>,
            },
            { field: "cores" },
          ],
        })}
        label="Machines"
        selectable
      />,
    );
    const row = screen.getByRole("row", { name: "alpha" });
    expect(row).not.toHaveAttribute("aria-labelledby");
    expect(
      screen.getByRole("checkbox", { name: "Select alpha" }),
    ).toBeInTheDocument();
  });

  it("never hides the header, whatever the arrangement says", () => {
    const { provider } = createMachineProvider({ rows: ROWS });
    render(
      <DataViews provider={provider}>
        <DataViewsTable
          id="t"
          columns={columns}
          label="Machines"
          settings={<DataTableSettingsMenu />}
        />
      </DataViews>,
    );
    act(() => {
      provider.store.preferences.arrange({
        "table.t.hidden": ["name", "cores"],
      });
    });
    // The arrangement hides a hideable column, and never the header.
    expect(
      screen.queryByRole("columnheader", { name: "Cores" }),
    ).not.toBeInTheDocument();
    expect(screen.getAllByRole("rowheader")).toHaveLength(3);
  });

  it("refuses two row headers, naming both", () => {
    expect(() =>
      createColumns({
        collection: machines,
        columns: [
          { field: "name", rowHeader: true },
          { field: "status", rowHeader: true },
        ],
      }),
    ).toThrow(/"name" and "status"/);
    const plain: readonly DataTableColumn[] = [
      { id: "name", header: "Host", rowHeader: true },
      { id: "status", header: "Status", rowHeader: true },
    ];
    const { provider } = createMachineProvider({ rows: ROWS });
    // React reports the render's throw on the console as well.
    const failure = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => failure.mockRestore());
    expect(() =>
      render(
        <DataTable provider={provider} columns={plain} label="Machines" />,
      ),
    ).toThrow(/"name" and "status"/);
  });

  it("names rows by nothing new where no column heads them", () => {
    const plain: readonly DataTableColumn[] = [{ id: "name", header: "Host" }];
    const { provider } = createMachineProvider({ rows: ROWS });
    render(
      <DataTable
        provider={provider}
        columns={plain}
        label="Machines"
        selectable
      />,
    );
    expect(screen.queryAllByRole("rowheader")).toHaveLength(0);
    expect(
      screen.getByRole("checkbox", { name: "Select m-1" }),
    ).toBeInTheDocument();
  });

  it("has no axe violations with a row header", async () => {
    const { container } = renderTable();
    await expectNoAxeViolations(container);
  });
});
