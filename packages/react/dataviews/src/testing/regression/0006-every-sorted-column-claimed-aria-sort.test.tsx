/**
 * Regression: only one column header claims the sort.
 *
 * Before the fix, every header whose field the ordering named carried
 * `aria-sort`, so an ordering of two terms announced two sorted columns
 * with nothing to say which came first — and every sortable header at rest
 * claimed `none` besides.
 */

import {
  buildMachine,
  createMachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import { render, screen, within } from "@testing-library/react";
import { act } from "react";
import { describe, expect, it } from "vitest";
import { declareMachineOrdering, elementAt } from "../../../testing/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";

describe("regression 0006 — every sorted column claimed aria-sort", () => {
  it("puts aria-sort on the first term's header alone", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
      capabilities: declareMachineOrdering(null),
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
    const listClaimed = () =>
      screen
        .getAllByRole("columnheader")
        .filter((header) => header.hasAttribute("aria-sort"));
    expect(listClaimed()).toEqual([]);
    act(() => {
      provider.store.query.setSort([
        { field: "status", direction: "desc" },
        { field: "name", direction: "asc" },
      ]);
    });
    expect(listClaimed()).toHaveLength(1);
    const status = elementAt(listClaimed(), 0);
    expect(status).toHaveAttribute("aria-sort", "descending");
    expect(
      within(status).getByRole("button", { name: "Status" }),
    ).toBeInTheDocument();
  });
});
