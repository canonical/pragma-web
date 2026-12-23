/**
 * Regression: a forbidden refresh withdraws the rows on screen, and the
 * pagination bar with them.
 *
 * Before the fix, a 403 was a failure: the rows kept from before stayed on
 * screen under "These items could not be refreshed: forbidden", and the bar
 * went on counting them. Now the table draws no row, says "You do not have
 * permission to see these items." once, politely, and the bar shows no
 * summary and offers no further page.
 */

import { createDataViewsProvider, createPage } from "@canonical/dataviews-core";
import {
  buildMachine,
  createMachineProvider,
  createManualSource,
  type Machine,
  machines,
} from "@canonical/dataviews-core/testing";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { MACHINE_CAPABILITIES } from "../../../testing/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import {
  DataViewsPagination,
  DataViewsTable,
} from "../../lib/pattern/DataViews/index.js";
import DataViews from "../../lib/pattern/DataViews/Provider.js";

afterEach(cleanup);

describe("regression 0126 — a forbidden refresh kept rows on screen", () => {
  it("draws no row, says no access once, and offers no further page", () => {
    const { provider, source } = createMachineProvider();
    render(
      <DataViews provider={provider}>
        <DataViewsTable
          id="t"
          columns={createColumns({
            collection: machines,
            columns: [{ field: "name", header: "Name" }],
          })}
          label="Machines"
          footer={<DataViewsPagination />}
        />
      </DataViews>,
    );
    // More rows match than one page shows, so the bar offers the next one.
    act(() => {
      source.readLatest().deliver({
        status: "succeeded",
        page: createPage({
          rows: [buildMachine("m-1", "alpha")],
          matched: 120,
        }),
      });
    });
    expect(screen.getByText("alpha")).toBeInTheDocument();
    const bar = screen.getByRole("navigation", { name: "Pagination" });
    expect(
      within(bar).getByRole("button", { name: "Next page" }),
    ).toBeEnabled();
    act(() => {
      provider.refresh();
    });
    act(() => {
      source
        .readLatest()
        .deliver({ status: "forbidden", cause: new Error("403") });
    });
    expect(screen.queryByText("alpha")).toBeNull();
    const table = screen.getByRole("table", { name: "Machines" });
    const said = within(table).getAllByRole("status");
    expect(said).toHaveLength(1);
    expect(said.at(0)).toHaveTextContent(
      "You do not have permission to see these items.",
    );
    expect(said.at(0)?.closest("[data-status]")).toHaveAttribute(
      "data-status",
      "no-access",
    );
    expect(bar).not.toHaveTextContent(/Showing/);
    expect(
      within(bar).getByRole("button", { name: "Next page" }),
    ).toBeDisabled();
  });

  it("draws the no-access status in a server render, with no row", () => {
    const { source } = createManualSource<Machine>({
      capabilities: MACHINE_CAPABILITIES,
    });
    const provider = createDataViewsProvider({
      collection: machines,
      // A source that can answer within the call, as a server render reads.
      source: {
        ...source,
        readDelivery: () => ({ status: "forbidden", cause: new Error("403") }),
      },
    });
    // What a server render does before rendering.
    provider.refresh();
    const html = renderToString(
      <DataViews provider={provider}>
        <DataViewsTable
          id="t"
          columns={createColumns({
            collection: machines,
            columns: [{ field: "name", header: "Name" }],
          })}
          label="Machines"
        />
      </DataViews>,
    );
    expect(html).toContain('data-status="no-access"');
    expect(html).toContain("You do not have permission to see these items.");
    // The header row and the status row, and no row of a record.
    const drawn = document.createElement("div");
    drawn.innerHTML = html;
    expect(within(drawn).getAllByRole("row")).toHaveLength(2);
  });
});
