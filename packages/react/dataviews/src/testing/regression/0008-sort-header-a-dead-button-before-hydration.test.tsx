/**
 * Regression: a sortable header is a link until scripts take over.
 *
 * Before the fix, the server sent each sortable header as a button, which
 * does nothing until a script runs — and nothing, ever, without one — so a
 * reader without scripting could not sort at all, and every reader was
 * offered a control that did not work yet.
 */

import { decodeQuery } from "@canonical/dataviews-core";
import {
  createMachineProvider,
  createRecordingNavigation,
  machines,
} from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { declareMachineOrdering } from "../../../testing/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";

describe("regression 0008 — a sort header was a dead button before hydration", () => {
  it("sends a link to the next ordering in place of a button", () => {
    const { provider } = createMachineProvider({
      navigation: createRecordingNavigation({ href: "/machines" }).navigation,
      capabilities: declareMachineOrdering(3),
    });
    const markup = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={createColumns({
          collection: machines,
          columns: [{ field: "cores", header: "Cores", sortable: true }],
        })}
        label="Machines"
      />,
    );
    expect(markup).not.toContain("<button");
    const href = /<a href="\/machines\?([^"]*)"[^>]*class="sort"/
      .exec(markup)
      ?.at(1);
    expect(href).toBeDefined();
    const query = decodeQuery({
      schema: machines.schema,
      params: new URLSearchParams((href ?? "").replaceAll("&amp;", "&")),
    });
    expect(query.issues).toEqual([]);
    expect(query.slice.sort).toEqual([{ field: "cores", direction: "asc" }]);
    expect(query.window.page).toBe(1);
  });
});
