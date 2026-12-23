/**
 * Regression: an ordering is read as it stands, not as it passed through.
 *
 * Before the fix every change spoke an announcement of its own, so a reader
 * who added a second term while the first announcement was still waiting
 * heard the ordering before the change and the ordering after it. What the
 * rows are ordered by has one latest answer, so it is said under a topic,
 * and what stood under that topic in the same moment is replaced.
 */

import {
  buildMachine,
  createMachineProvider,
  installFakeClock,
  machines,
} from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  declareMachineOrdering,
  readAnnouncements,
} from "../../../testing/index.js";
import { COALESCE_DELAY_MS } from "../../lib/common/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";

const columns = createColumns({
  collection: machines,
  columns: [
    { field: "name", header: "Name", sortable: true },
    { field: "status", header: "Status", sortable: true },
  ],
});

// What counts as one moment is this case's subject, so it decides the time.
beforeEach(() => {
  installFakeClock("every");
});

describe("regression 0061 — an ordering was read as it passed through", () => {
  it("says the ordering that stands, once, for two changes made in one moment", async () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
      capabilities: declareMachineOrdering(2),
    });
    render(
      <DataViewsTable
        id="t"
        provider={provider}
        columns={columns}
        label="Machines"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    // Still inside the announcer's short wait: the ordering below stands
    // where the one above stood, rather than being read after it.
    act(() => {
      vi.advanceTimersByTime(COALESCE_DELAY_MS / 2);
    });
    fireEvent.click(screen.getByRole("button", { name: "Status" }), {
      shiftKey: true,
    });

    expect(await readAnnouncements()).toEqual([
      "Sorted by name, ascending; then status, ascending.",
    ]);
  });
});
