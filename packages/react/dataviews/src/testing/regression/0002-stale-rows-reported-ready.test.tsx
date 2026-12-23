/**
 * Regression: rows an earlier query produced are reported stale, and a
 * sort the source never declared is never offered.
 *
 * Before the fix, one click on a sortable header whose field the source
 * had not declared put a refused term in the query for good; the table
 * kept rendering the last rows that worked while reporting them ready, so
 * nothing told the reader those rows no longer answered what they asked.
 *
 * The staleness is driven here through a request the source fails rather
 * than one it refuses: a refused ordering is never offered now, and the
 * table's reading of a result that no longer answers the query is the same
 * for both — the rows stay, and the status row says why they are stale.
 */

import { declareCapabilities } from "@canonical/dataviews-core";
import {
  buildMachine,
  buildPage,
  createMachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";

const columns = createColumns({
  collection: machines,
  columns: [
    { field: "name", header: "Name", sortable: true },
    { field: "status", header: "Status", sortable: true },
  ],
});

/** A source that orders by `name` alone, answered by hand. */
const createSortableByName = () =>
  createMachineProvider({
    capabilities: declareCapabilities(machines, {
      sort: { fields: ["name"], terms: 1 },
    }),
  });

afterEach(cleanup);

describe("regression 0002 — stale rows reported ready", () => {
  it("keeps the rows in view and says they are stale, and why", () => {
    const { provider, source } = createSortableByName();
    render(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={columns}
        label="Machines"
      />,
    );
    act(() => {
      source.readLatest().deliver({
        status: "succeeded",
        page: buildPage([buildMachine("m-1", "alpha")]),
      });
    });
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    // The ordering issued a second request, which the source fails.
    expect(source.calls).toHaveLength(2);
    act(() => {
      source.readLatest().deliver({
        status: "failed",
        failure: {
          reason: "the inventory is unreachable",
          cause: null,
          transient: null,
        },
      });
    });
    const table = screen.getByRole("table", { name: "Machines" });
    expect(within(table).getByRole("status")).toHaveTextContent(
      "These items do not match the current query: the inventory is unreachable.",
    );
    expect(
      within(table).getByRole("cell", { name: "alpha" }),
    ).toBeInTheDocument();
  });

  it("offers sorting only on the fields the source declares", () => {
    const { provider } = createSortableByName();
    render(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={columns}
        label="Machines"
      />,
    );
    expect(screen.getByRole("button", { name: "Name" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Status" })).toBeNull();
  });
});
