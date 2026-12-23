/**
 * Regression: hiding a column from its header menu sent focus to nothing when
 * the heading taking its place held no control.
 *
 * Before the fix, focus went to the first control of the heading now
 * standing where the hidden column stood, and nowhere when that heading had
 * none — a column that can neither be sorted, hidden nor moved has no menu —
 * so a keyboard reader was left on the document. Focus now walks to the
 * nearest heading with a control, and to the table's settings last.
 */

import {
  buildMachine,
  createMachineProvider,
  installPopoverStandIn,
  machines,
} from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openMenuFrom } from "../../../testing/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";
import { DataTableSettingsMenu } from "../../lib/subcomponent/DataTableSettingsMenu/index.js";

describe("regression 0057 — hiding a column left focus on a heading with no control", () => {
  let uninstallPopovers: () => void;
  beforeAll(() => {
    uninstallPopovers = installPopoverStandIn();
  });
  afterAll(() => {
    uninstallPopovers();
  });

  it("hands focus to the table's settings when no heading has a control", async () => {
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
            { field: "status", header: "Status" },
            { field: "name", header: "Name", hideable: false },
          ],
        })}
        label="Machines"
        settings={<DataTableSettingsMenu />}
      />,
    );
    await openMenuFrom(
      screen.getByRole("button", { name: "Column options for Status" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Hide column" }));
    // Name, alone, can be neither sorted, hidden nor moved: it has no menu.
    expect(
      screen.queryByRole("button", { name: "Column options for Name" }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Table settings" }),
    ).toHaveFocus();
  });
});
