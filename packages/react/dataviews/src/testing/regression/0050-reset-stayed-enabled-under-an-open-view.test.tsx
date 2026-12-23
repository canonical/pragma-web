/**
 * Regression: "Reset table settings" stayed enabled under an open view,
 * changed nothing and announced a reset.
 *
 * Before the fix, whether a reset changed anything was read from the whole
 * arrangement in force, which includes the open view's saved arrangement:
 * with a view saved hiding a column and no change of the viewer's own, the
 * item stayed enabled forever, removed keys the viewer's layer did not hold
 * and still said "Table settings reset". A reset now reads the viewer's own
 * layer alone.
 */

import {
  buildMachine,
  createMachineProvider,
  fakeAnnouncerClock,
  installPopoverStandIn,
  machines,
} from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createMemoryViewStore,
  declareMachineOrdering,
  openMenuFrom,
  readAnnouncements,
} from "../../../testing/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import {
  DataViews,
  DataViewsTable,
} from "../../lib/pattern/DataViews/index.js";
import { DataTableSettingsMenu } from "../../lib/subcomponent/DataTableSettingsMenu/index.js";

beforeEach(() => {
  fakeAnnouncerClock();
});

describe("regression 0050 — reset stayed enabled under an open view", () => {
  let uninstallPopovers: () => void;
  beforeAll(() => {
    uninstallPopovers = installPopoverStandIn();
  });
  afterAll(() => {
    uninstallPopovers();
  });

  it("offers no reset and announces none while only the view hides a column", async () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
      capabilities: declareMachineOrdering(null),
      views: createMemoryViewStore().store,
    });
    const { views } = provider;
    if (views === null) {
      throw new Error("a provider given a view store keeps saved views");
    }
    render(
      <DataViews provider={provider}>
        <DataViewsTable
          id="t"
          columns={createColumns({
            collection: machines,
            columns: [
              { field: "name", header: "Name" },
              { field: "status", header: "Status" },
            ],
          })}
          label="Machines"
          settings={<DataTableSettingsMenu />}
        />
      </DataViews>,
    );
    act(() => {
      provider.store.preferences.arrange({ "table.t.hidden": ["status"] });
    });
    const created = await act(() => views.saveAs("Without status"));
    if (created.status !== "saved") {
      throw new Error(`the view was not saved: ${created.status}`);
    }
    act(() => {
      provider.store.preferences.arrange({ "table.t.hidden": undefined });
    });
    await act(() => views.open(created.view.id));
    await openMenuFrom(screen.getByRole("button", { name: "Table settings" }));
    const reset = screen.getByRole("menuitem", {
      name: "Reset table settings",
    });
    expect(reset).toHaveClass("disabled");
    fireEvent.click(reset);
    expect(await readAnnouncements()).toEqual([]);
  });
});
