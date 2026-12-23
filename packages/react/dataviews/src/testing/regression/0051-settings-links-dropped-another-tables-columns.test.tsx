/**
 * Regression: a settings link, followed without scripts, dropped what
 * another table over the same presentation had hidden and ordered.
 *
 * Before the fix, a link's arrangement was spelled from the columns of the
 * table the link was in, so its hidden list and its order named that table's
 * columns alone, and following it showed another table's hidden columns
 * again. A link now carries the table's stored lists whole, and another
 * table's parameters as they were.
 */

import {
  buildMachine,
  createMachineProvider,
  createRecordingNavigation,
  machines,
} from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";
import { DataTableSettingsMenu } from "../../lib/subcomponent/DataTableSettingsMenu/index.js";

describe("regression 0051 — settings links dropped another table's columns", () => {
  it("keeps another table's hidden and ordered ids in every link", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
      navigation: createRecordingNavigation({
        href: "/machines?table.t.order=owner&table.t.order=name&table.t.hidden=owner&table.other.hidden=name",
      }).navigation,
    });
    const container = document.createElement("div");
    container.innerHTML = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={createColumns({
          collection: machines,
          columns: [
            { field: "name", header: "Name" },
            { field: "status", header: "Status" },
          ],
        })}
        label="Machines"
        settings={<DataTableSettingsMenu />}
      />,
    );
    const hide = [...container.querySelectorAll("[popover] a[href]")].find(
      (link) => link.textContent === "Hide Status",
    );
    const { searchParams: params } = new URL(
      hide?.getAttribute("href") ?? "",
      "https://example.com",
    );
    expect(params.getAll("table.t.hidden")).toEqual(["owner", "status"]);
    expect(params.getAll("table.t.order")).toEqual(["owner", "name"]);
    expect(params.getAll("table.other.hidden")).toEqual(["name"]);
  });
});
