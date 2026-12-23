/**
 * Regression: the page size select is named without a colon.
 *
 * Before the fix the bar's label was "Items per page:", so a screen reader
 * read the colon as part of the control's name, and the bar counted items
 * where the table counts rows.
 */

import { createMachineProvider } from "@canonical/dataviews-core/testing";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataViewsPagination } from "../../lib/pattern/DataViews/common/controls/DataViewsPagination/index.js";

describe("regression 0060 — a colon was read into the page size name", () => {
  it("names the page size select by its words alone", () => {
    const { provider } = createMachineProvider();
    render(<DataViewsPagination provider={provider} />);
    const size = screen.getByRole<HTMLSelectElement>("combobox", {
      name: "Items per page",
    });
    expect(size).toHaveAccessibleName("Items per page");
    // The label's own words: what a reader hears is the name above, and a
    // colon anywhere else in the bar is not this case's business.
    expect(size.labels?.item(0)?.textContent ?? "").not.toContain(":");
  });
});
