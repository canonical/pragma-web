/**
 * Regression: a refusal's reason belongs to the ordering it was refused over.
 *
 * Before the fix, the header recorded that ordering inside a state updater,
 * which React may run only after a later change in the same event. A sort
 * something else applied in that event was then recorded as the refused
 * ordering, so the reason stood over an ordering nobody had refused.
 */

import {
  buildMachine,
  createMachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, onTestFinished } from "vitest";
import { declareMachineOrdering } from "../../../testing/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";

describe("regression 0022 — a refusal was recorded over a later ordering", () => {
  it("drops the reason when the same event changes the ordering after the refusal", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
      capabilities: declareMachineOrdering(1),
    });
    // A host listener reacting to the same Shift-click, after the header:
    // the ordering it meets, and what its own sort was refused.
    const seen: { sort: readonly unknown[]; refused: number }[] = [];
    const sortOnShift = (event: MouseEvent) => {
      if (event.shiftKey) {
        const { sort } = provider.store.query.state.get().slice;
        const refused = provider.store.query.setSort([
          { field: "name", direction: "desc" },
        ]).length;
        seen.push({ sort, refused });
      }
    };
    document.addEventListener("click", sortOnShift);
    onTestFinished(() => {
      document.removeEventListener("click", sortOnShift);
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
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    const status = screen.getByRole("button", { name: "Status" });
    fireEvent.click(status, { shiftKey: true });
    // The header's own Shift-click was refused, leaving the ordering as it
    // stood, then the host's sort accepted.
    expect(seen).toEqual([
      { sort: [{ field: "name", direction: "asc" }], refused: 0 },
    ]);
    expect(provider.store.query.state.get().slice.sort).toEqual([
      { field: "name", direction: "desc" },
    ]);
    const header = screen.getByRole("columnheader", { name: "Status" });
    expect(header.querySelector(".sort-reason")).toBeEmptyDOMElement();
  });
});
