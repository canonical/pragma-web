/**
 * Regression: a live resize renders no header menu again.
 *
 * Before the fix, every frame of a column resize re-rendered the table's
 * header row, and each sortable header's menu with it — the menu handed a
 * new callback on every render — so a wide table paid a whole menu's hooks
 * per column per frame of the drag.
 *
 * The open menu's list is a pass-through counter: a spy that runs the real
 * list on every render and counts the calls. React offers no per-component
 * render count to read otherwise, so its module is replaced with the real
 * one, spied.
 */

import {
  buildMachine,
  createMachineProvider,
  installPopoverStandIn,
  machines,
} from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  declareMachineOrdering,
  openMenuFrom,
} from "../../../testing/index.js";
import MenuList from "../../lib/common/DropdownButtonStandIn/common/MenuList/MenuList.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";

// Each call of the spied list is a render of the open column menu.
vi.mock(
  "../../lib/common/DropdownButtonStandIn/common/MenuList/MenuList.js",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../lib/common/DropdownButtonStandIn/common/MenuList/MenuList.js")
      >();
    return { default: vi.fn(actual.default) };
  },
);

const renders = vi.mocked(MenuList);

describe("regression 0014 — a resize preview re-rendered every header menu", () => {
  let uninstallPopovers: () => void;
  beforeAll(() => {
    uninstallPopovers = installPopoverStandIn();
  });
  afterAll(() => {
    uninstallPopovers();
  });

  it("renders no opened menu again for a resize step", async () => {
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
            {
              field: "name",
              header: "Name",
              sortable: true,
              resizable: true,
              sizing: { kind: "flex", weight: 1, minPx: 50 },
            },
            { field: "status", header: "Status", sortable: true },
          ],
        })}
        label="Machines"
      />,
    );
    // Status's menu stays open through the resize: a closed menu is only its
    // button, so an open one is the menu a resize could render again.
    await openMenuFrom(
      screen.getByRole("button", { name: "Column options for Status" }),
    );
    expect(renders).toHaveBeenCalled();
    const readTracks = () =>
      screen
        .getByRole("table", { name: "Machines" })
        .style.getPropertyValue("--data-table-columns");
    const before = readTracks();
    renders.mockClear();
    // The resize handle, named for its column: the open menu draws a
    // separator of its own between the sort and the column's place.
    fireEvent.keyDown(screen.getByRole("separator", { name: "Name" }), {
      key: "ArrowRight",
    });
    // The geometry moved, and not one menu rendered for it.
    expect(readTracks()).not.toBe(before);
    expect(screen.getByRole("menu", { hidden: true })).toBeInTheDocument();
    expect(renders).not.toHaveBeenCalled();
  });
});
