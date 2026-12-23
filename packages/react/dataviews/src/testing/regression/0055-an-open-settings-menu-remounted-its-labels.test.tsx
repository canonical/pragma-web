/**
 * Regression: the settings menu remounted every item's label whenever the
 * columns changed while it was open.
 *
 * Before the fix, every item carried a label component made for it, so a
 * change arriving while the menu was open — another table on the provider,
 * a store read — gave every item a component of a new type, and each label
 * was unmounted and mounted again. Every item now renders one shared label.
 */

import {
  buildMachine,
  createMachineProvider,
  installPopoverStandIn,
  machines,
} from "@canonical/dataviews-core/testing";
import { act, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openMenuFrom } from "../../../testing/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";
import { DataTableSettingsMenu } from "../../lib/subcomponent/DataTableSettingsMenu/index.js";

describe("regression 0055 — an open settings menu remounted its labels", () => {
  let uninstallPopovers: () => void;
  beforeAll(() => {
    uninstallPopovers = installPopoverStandIn();
  });
  afterAll(() => {
    uninstallPopovers();
  });

  it("keeps an item's label mounted through a change to another column", async () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
    });
    render(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={createColumns({
          collection: machines,
          columns: [
            { field: "name", header: "Name" },
            { field: "status", header: "Status" },
            { field: "cores", header: "Cores" },
          ],
        })}
        label="Machines"
        settings={<DataTableSettingsMenu />}
      />,
    );
    await openMenuFrom(screen.getByRole("button", { name: "Table settings" }));
    const label = screen
      .getByRole("menuitem", { name: "Hide Name" })
      .querySelector(".label");
    expect(label).not.toBeNull();
    act(() => {
      provider.store.preferences.arrange({ "table.t.hidden": ["cores"] });
    });
    expect(screen.getByRole("menuitem", { name: "Show Cores" })).toBeVisible();
    expect(
      screen
        .getByRole("menuitem", { name: "Hide Name" })
        .querySelector(".label"),
    ).toBe(label);
  });
});
