/**
 * Regression: an announcement rendered the table's header row again.
 *
 * Before the fix, what the table last announced was state of the table
 * itself, so saying something — "Name is always shown", which changes no
 * arrangement — rendered the table again and every header cell with it.
 * The announcer holds what it says, and saying something renders its region
 * alone.
 *
 * Header cells are counted by a pass-through counter: a spy that runs the
 * real cell on every render. React offers no per-component render count to
 * read otherwise, as regression 0014 found.
 */

import {
  buildMachine,
  createMachineProvider,
  fakeAnnouncerClock,
  installPopoverStandIn,
  machines,
} from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { openMenuFrom, readAnnouncements } from "../../../testing/index.js";
import HeaderCell from "../../lib/pattern/DataViews/common/renderers/DataTable/common/HeaderCell/HeaderCell.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";
import { DataTableSettingsMenu } from "../../lib/subcomponent/DataTableSettingsMenu/index.js";

vi.mock(
  "../../lib/pattern/DataViews/common/renderers/DataTable/common/HeaderCell/HeaderCell.js",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../lib/pattern/DataViews/common/renderers/DataTable/common/HeaderCell/HeaderCell.js")
      >();
    return { default: vi.fn(actual.default) };
  },
);

const renders = vi.mocked(HeaderCell);

beforeEach(() => {
  fakeAnnouncerClock();
});

describe("regression 0054 — an announcement rendered the header row again", () => {
  let uninstallPopovers: () => void;
  beforeAll(() => {
    uninstallPopovers = installPopoverStandIn();
  });
  afterAll(() => {
    uninstallPopovers();
  });

  it("renders no header cell to say that a column is always shown", async () => {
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
            { field: "name", header: "Name", hideable: false },
            { field: "status", header: "Status" },
          ],
        })}
        label="Machines"
        settings={<DataTableSettingsMenu />}
      />,
    );
    await openMenuFrom(screen.getByRole("button", { name: "Table settings" }));
    const item = screen.getByRole("menuitem", {
      name: "Name is always shown",
    });
    expect(renders).toHaveBeenCalled();
    renders.mockClear();
    fireEvent.click(item);
    expect(await readAnnouncements()).toEqual(["Name is always shown"]);
    expect(renders).not.toHaveBeenCalled();
  });
});
