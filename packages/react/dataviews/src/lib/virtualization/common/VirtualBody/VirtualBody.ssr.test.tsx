/**
 * On the server there is no viewport, so a virtualized table renders its whole
 * current window: the markup a reader without JavaScript gets is complete,
 * and the range narrows it once the client measures.
 */

import { readProviderHost } from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  createMachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { deliverRows } from "../../../../../testing/index.js";
import { createColumns } from "../../../pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../../pattern/DataViews/common/renderers/DataViewsTable/index.js";
import virtualizeRows from "../../virtualizeRows.js";

describe("virtualized DataViewsTable SSR", () => {
  it("renders every row of the window, each at its logical position", () => {
    // Rows the server already holds, fed to the provider by hand: nothing
    // observes it there, so nothing else would ask the source.
    const { provider } = createMachineProvider();
    const host = readProviderHost(provider);
    host.complete(
      host.refresh(),
      deliverRows(
        Array.from({ length: 30 }, (_, position) =>
          buildMachine(`m-${position}`, `host-${position}`),
        ),
      ),
    );
    const html = renderToString(
      <DataViewsTable
        id="t"
        provider={provider}
        label="Machines"
        columns={createColumns({
          collection: machines,
          columns: [{ field: "name", header: "Name" }],
        })}
        virtualization={virtualizeRows({ estimatedRowHeight: 32 })}
      />,
    );
    expect(html).toContain('aria-rowcount="31"');
    expect(html.match(/<tr /g)).toHaveLength(31);
    expect(html).toContain('aria-rowindex="31"');
    expect(html).toContain("host-29");
    expect(html).not.toContain("padding-block");
  });
});
