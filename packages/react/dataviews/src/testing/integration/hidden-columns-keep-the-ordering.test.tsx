/**
 * Hiding a column keeps the ordering: a sorted column hidden from the table's
 * settings still orders the rows and still shows its term in the sort panel,
 * the query and its requests are what they were, and exactly one heading —
 * the first term's, where it is shown — carries `aria-sort`, and none while
 * that column is hidden.
 */

import type { ViewPresentation } from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  createMachineProvider,
  installPopoverStandIn,
  machines,
} from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { act } from "react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  declareMachineOrdering,
  openMenuFrom,
} from "../../../testing/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import {
  DataViews,
  DataViewsSortPanel,
  DataViewsTable,
} from "../../lib/pattern/DataViews/index.js";
import { DataTableSettingsMenu } from "../../lib/subcomponent/DataTableSettingsMenu/index.js";

const columns = createColumns({
  collection: machines,
  columns: [
    { field: "name", header: "Name", sortable: true },
    { field: "status", header: "Status", sortable: true },
    { field: "cores", header: "Cores", sortable: true },
  ],
});

/**
 * Choose one item from the table's settings menu: the trigger read within
 * its settings cell and the item within the open menu, as a named role
 * query over the whole document names every button and item it meets.
 */
const choose = async (name: string): Promise<void> => {
  const cell = document.querySelector<HTMLElement>(
    ".ds.data-table-settings-cell",
  );
  if (cell === null) {
    throw new Error("expected the table's settings cell");
  }
  const menu = await openMenuFrom(
    within(cell).getByRole("button", { name: "Table settings" }),
  );
  fireEvent.click(within(menu).getByRole("menuitem", { name }));
};

/** The headings carrying `aria-sort`, with the value each carries. */
const listClaims = (): readonly (readonly [string | null, string | null])[] =>
  [...document.querySelectorAll("th[aria-sort]")].map((header) => [
    header.querySelector(".label")?.textContent ?? null,
    header.getAttribute("aria-sort"),
  ]);

/** The terms the sort panel lists, as it states each. */
const listTerms = (): readonly (string | null)[] =>
  [
    ...screen
      .getByRole("region", { name: "Sort" })
      .querySelectorAll("li > span"),
  ].map((term) => term.textContent);

/**
 * A table and its sort panel ordered by Status, descending, then Cores,
 * with the columns arranged as given once the ordering stands: the
 * arrangement a reader's earlier choices in the settings menu left.
 */
const renderOrdered = (arrangement?: ViewPresentation) => {
  const { provider, source } = createMachineProvider({
    rows: [buildMachine("m-1", "alpha")],
    capabilities: declareMachineOrdering(null),
  });
  render(
    <DataViews provider={provider}>
      <DataViewsSortPanel />
      <DataViewsTable
        id="t"
        columns={columns}
        label="Machines"
        settings={<DataTableSettingsMenu />}
      />
    </DataViews>,
  );
  act(() => {
    provider.store.query.setSort([
      { field: "status", direction: "desc" },
      { field: "cores", direction: "asc" },
    ]);
  });
  const sort = provider.store.query.state.get().slice.sort;
  const requests = source.calls.length;
  if (arrangement !== undefined) {
    act(() => {
      provider.store.preferences.arrange(arrangement);
    });
  }
  /** Nothing of the columns' arrangement reached the query or the source. */
  const expectOrderingKept = (): void => {
    expect(provider.store.query.state.get().slice.sort).toBe(sort);
    expect(source.calls).toHaveLength(requests);
  };
  return { expectOrderingKept };
};

describe("hidden columns keep the ordering", () => {
  let uninstallPopovers: () => void;
  beforeAll(() => {
    uninstallPopovers = installPopoverStandIn();
  });
  afterAll(() => {
    uninstallPopovers();
  });

  it("keeps the first term's heading claiming as the second term's column is hidden", async () => {
    const { expectOrderingKept } = renderOrdered();
    expect(listClaims()).toEqual([["Status", "descending"]]);
    await choose("Hide Cores");
    expect(listClaims()).toEqual([["Status", "descending"]]);
    expectOrderingKept();
  });

  it("lets no heading claim while the first term's column is hidden, and lists both terms in the sort panel", async () => {
    const { expectOrderingKept } = renderOrdered({
      "table.t.hidden": ["cores"],
    });
    // No later term's column takes the claim over.
    await choose("Hide Status");
    await choose("Show Cores");
    expect(listClaims()).toEqual([]);
    expect(listTerms()).toEqual(["status, descending", "cores, ascending"]);
    expectOrderingKept();
  });

  it("claims from wherever the first term's column stands once it is shown again", async () => {
    const { expectOrderingKept } = renderOrdered({
      "table.t.hidden": ["status"],
    });
    await choose("Show Status");
    await choose("Move Status left");
    expect(listClaims()).toEqual([["Status", "descending"]]);
    expectOrderingKept();
  });
});
