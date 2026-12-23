/**
 * Regression: before scripts run, the settings menu spelled the query again
 * for every link it offered.
 *
 * Before the fix, each of the up to three links per column read the applied
 * query and encoded it through the location afresh, so a server render of a
 * wide table encoded the same query a hundred times and more. Every link is
 * now spelled over one reading of the query.
 */

import {
  buildMachine,
  createMachineProvider,
  createRecordingNavigation,
  machines,
} from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";
import { DataTableSettingsMenu } from "../../lib/subcomponent/DataTableSettingsMenu/index.js";

describe("regression 0056 — settings links spelled the query once per link", () => {
  it("spells the query once for every link the menu offers", () => {
    const { navigation } = createRecordingNavigation({
      href: "/machines?status=running",
    });
    // Every link the provider spells goes through the adapter's href.
    const spell = vi.fn(navigation.spellHref);
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
      navigation: { ...navigation, spellHref: spell },
    });
    const markup = renderToString(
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
    expect(markup.match(/<a [^>]*href=/g)?.length).toBeGreaterThan(3);
    expect(spell).toHaveBeenCalledTimes(1);
  });
});
