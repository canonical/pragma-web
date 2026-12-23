import {
  buildMachine,
  createMachineProvider,
  type MachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { createColumns } from "../src/lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../src/lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";
import declareMachineOrdering from "./declareMachineOrdering.js";

/**
 * Render a table over a source ordering by at most one term, with Name
 * already sorted, so a Shift-activated Status is refused. Answers the
 * provider, Status's sort button as first rendered — a node a remount of
 * the column leaves detached, so no test clicks it after hiding the
 * column — and a finder for the reason region of whichever Status header
 * is mounted now.
 *
 * @note Impure: renders into the document and sorts the provider by Name.
 */
export default function renderRefusingTable(): {
  readonly provider: MachineProvider;
  readonly status: HTMLElement;
  readonly findReason: () => Element | null;
} {
  const { provider } = createMachineProvider({
    rows: [buildMachine("m-1", "alpha")],
    capabilities: declareMachineOrdering(1),
  });
  render(
    <DataViewsTable
      id="t"
      provider={provider}
      columns={createColumns({
        collection: machines,
        columns: [
          { field: "name", header: "Name", sortable: true },
          { field: "status", header: "Status", sortable: true },
        ],
      })}
      label="Machines"
    />,
  );
  const table = within(screen.getByRole("table", { name: "Machines" }));
  fireEvent.click(table.getByRole("button", { name: "Name" }));
  const status = table.getByRole("button", { name: "Status" });
  // Found afresh each time, by the id the role and name pinned once: hiding
  // and showing the column remounts its header under the same id, and a
  // node held from before would still read the old text.
  const { id } = status;
  const findReason = (): Element | null =>
    document.getElementById(id)?.closest("th")?.querySelector(".sort-reason") ??
    null;
  return { provider, status, findReason };
}
