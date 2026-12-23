/**
 * Regression: a resize handle is not sent before it works.
 *
 * Before the fix, the server sent each resizable column's handle as a
 * focusable separator whose arrow keys resize only once scripts run, so a
 * reader could tab to a control that did nothing — and, without scripts,
 * never would.
 */

import {
  buildMachine,
  createMachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";

describe("regression 0018 — a resize handle focusable before hydration", () => {
  it("sends no separator and nothing focusable for a resizable column", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
    });
    const markup = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={createColumns({
          collection: machines,
          columns: [
            { field: "name", header: "Name", resizable: true },
            { field: "status", header: "Status" },
          ],
        })}
        label="Machines"
      />,
    );
    expect(markup).not.toContain('role="separator"');
    // Only the table itself is a stop, so a keyboard scrolls it.
    expect(markup).not.toMatch(/<(?!table)[a-z]+[^>]* tabindex="0"/);
  });
});
