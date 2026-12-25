/**
 * Regression: a reader who moves on as a header menu closes keeps their place.
 *
 * A browser tells of a closed menu some milliseconds after it has closed.
 * Before the fix, the menu gave the focus back to its button only then,
 * wherever the focus was: Escape and Tab in quick succession ended on the
 * button of the menu just closed, and Enter on the next column's button
 * opened the first column's menu again. The menu now gives the focus back as
 * it closes, and takes it from no control the reader has reached since.
 */

import {
  buildMachine,
  createMachineProvider,
  installPopoverStandIn,
  machines,
} from "@canonical/dataviews-core/testing";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, onTestFinished } from "vitest";
import { openMenuFrom } from "../../../testing/index.js";
import { createColumns } from "../../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import { DataViewsTable } from "../../lib/pattern/DataViews/common/renderers/DataViewsTable/index.js";

describe("regression 0146 — a closing menu took the focus back from a fast reader", () => {
  it("gives the focus back as it closes, and leaves it where the reader takes it next", async () => {
    onTestFinished(installPopoverStandIn());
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
          ],
        })}
        label="Machines"
      />,
    );
    const name = screen.getByRole("button", {
      name: "Column options for Name",
    });
    const status = screen.getByRole("button", {
      name: "Column options for Status",
    });
    name.focus();
    await openMenuFrom(name);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(name).toHaveFocus();

    // The reader is on the next button before the browser tells of the close.
    act(() => status.focus());
    await act(async () => {});
    expect(name).toHaveAttribute("aria-expanded", "false");
    expect(status).toHaveFocus();
  });
});
