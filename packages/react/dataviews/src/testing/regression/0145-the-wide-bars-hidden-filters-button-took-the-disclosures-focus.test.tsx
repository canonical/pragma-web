/**
 * Regression: a reader on the summary of the query bar's filters disclosure
 * keeps focus as scripts take over in a wide bar.
 *
 * The disclosure goes once scripts run, and its focus goes to the bar's
 * button of the same name, or else to the bar's entry. Before the fix, with
 * no filter applied, a reader on the summary "Filters" was handed to the
 * narrow bar's button of that name, which a wide bar hides, and was left
 * with focus on the page's body. That button is now passed over, and the
 * entry takes the focus.
 */

import {
  createMachineProvider,
  createRecordingNavigation,
  installPopoverStandIn,
} from "@canonical/dataviews-core/testing";
import { act, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished } from "vitest";
import {
  DataViews,
  DataViewsQueryBar,
} from "../../lib/pattern/DataViews/index.js";

/** The bar with no filter applied. */
const buildBar = () => (
  <DataViews
    provider={
      createMachineProvider({
        navigation: createRecordingNavigation({ href: "/machines" }).navigation,
      }).provider
    }
  >
    <DataViewsQueryBar />
  </DataViews>
);

describe("regression 0145 — the disclosure's focus lost to a hidden button", () => {
  it("hands the focus to the entry, past the wide bar's hidden button", async () => {
    // The entry shows its suggestions as it takes the focus.
    onTestFinished(installPopoverStandIn());
    // The tests load no stylesheet: this is the bar's own rule while wide.
    const style = document.createElement("style");
    style.textContent =
      ".ds.data-views-query-bar > .summary { display: none; }";
    document.head.append(style);
    const container = document.createElement("div");
    container.innerHTML = renderToString(buildBar());
    document.body.append(container);
    onTestFinished(() => {
      container.remove();
      style.remove();
    });
    const summary = within(container).getByText("Filters", {
      selector: "summary",
    });
    summary.focus();
    expect(summary).toHaveFocus();

    const root = await act(async () => hydrateRoot(container, buildBar()));
    onTestFinished(() => {
      act(() => {
        root.unmount();
      });
    });

    const hidden = within(container).getByText("Filters", {
      selector: "button.summary *",
    });
    expect(hidden).not.toBeVisible();
    expect(
      within(container).getByRole("combobox", { name: "Filter items" }),
    ).toHaveFocus();
  });
});
