/**
 * Regression: a resize is held to the declared bounds every time, and the
 * table's trailing edge carries no resize control.
 *
 * Before the fix, a resize committed a fixed-width override and every
 * later resize was clamped against that override rather than the declared
 * sizing, so a second arrow key could take a column past its maximum; and
 * the last column carried a control on the table's own edge, with nothing
 * beyond it to trade width with.
 */

import { declareCapabilities } from "@canonical/dataviews-core";
import {
  buildMachine,
  createMachineProvider,
  type Machine,
  type MachineFields,
  machines,
} from "@canonical/dataviews-core/testing";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";

afterEach(cleanup);

/**
 * A table over one loaded row, with the given columns. The source declares
 * nothing beyond delivering rows, and answers every request at once.
 */
const mountTable = (
  columns: Parameters<
    typeof createColumns<MachineFields, Machine>
  >[0]["columns"],
) => {
  const { provider } = createMachineProvider({
    rows: [buildMachine("m-1", "alpha")],
    capabilities: declareCapabilities(machines, {}),
  });
  render(
    <DataViewsTable
      id="t"
      provider={provider}
      columns={createColumns({ collection: machines, columns })}
      label="Machines"
    />,
  );
  return provider;
};

describe("regression 0001 — a resize past the declared bounds", () => {
  it("stops a second step at the declared maximum, after an override", () => {
    mountTable([
      {
        field: "name",
        header: "Name",
        resizable: true,
        sizing: { kind: "flex", weight: 1, minPx: 50, maxPx: 80 },
      },
      { field: "status", header: "Status" },
    ]);
    const handle = screen.getByRole("separator");
    const readTracks = (): string =>
      screen
        .getByRole("table", { name: "Machines" })
        .style.getPropertyValue("--data-table-columns");
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(readTracks()).toBe("80px 96px");
    expect(handle).toHaveAttribute("aria-valuenow", "80");
  });

  it("offers no resize control on the last column", () => {
    mountTable([
      { field: "name", header: "Name", resizable: true },
      { field: "status", header: "Status", resizable: true },
    ]);
    expect(screen.getAllByRole("separator")).toHaveLength(1);
    expect(screen.getByRole("separator")).toHaveAccessibleName("Name");
  });
});
