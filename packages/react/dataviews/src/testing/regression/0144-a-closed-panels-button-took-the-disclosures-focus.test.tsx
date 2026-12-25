/**
 * Regression: a reader in the query bar's filters disclosure keeps focus as
 * scripts take over, past a quick filter's closed panel.
 *
 * The disclosure goes once scripts run, and its focus goes to the bar's
 * button of the same name, or else to the bar's entry. Before the fix, a
 * reader on "Match none of these instead" was handed to the button of that
 * name in a quick filter's closed panel, which cannot take focus, and was
 * left with focus on the page's body. That button is now passed over, and
 * the entry takes the focus.
 */

import {
  createRecordingNavigation,
  installPopoverStandIn,
} from "@canonical/dataviews-core/testing";
import { act, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished } from "vitest";
import { createQuickFilterProvider } from "../../../testing/index.js";
import {
  DataViews,
  DataViewsQueryBar,
} from "../../lib/pattern/DataViews/index.js";

const SWITCH = "Match none of these instead";

/** The bar over a standing status, with the status as a filter button too. */
const buildBar = () => (
  <DataViews
    provider={createQuickFilterProvider({
      navigation: createRecordingNavigation({ href: "/hosts?status=ready" })
        .navigation,
    })}
  >
    <DataViewsQueryBar
      quickFilters={[{ field: "status", arrangement: "button" }]}
    />
  </DataViews>
);

describe("regression 0144 — the disclosure's focus lost to a closed panel", () => {
  it("hands the focus to the entry, past the closed panel's button", async () => {
    // The entry shows its suggestions as it takes the focus.
    onTestFinished(installPopoverStandIn());
    const container = document.createElement("div");
    container.innerHTML = renderToString(buildBar());
    document.body.append(container);
    onTestFinished(() => {
      container.remove();
    });
    const disclosure = within(container)
      .getByText("Filters (1)")
      .closest("details");
    if (disclosure === null) throw new Error("the server drew no disclosure");
    disclosure.open = true;
    const link = within(disclosure).getByRole("link", { name: SWITCH });
    link.focus();
    expect(link).toHaveFocus();

    const root = await act(async () => hydrateRoot(container, buildBar()));
    onTestFinished(() => {
      act(() => {
        root.unmount();
      });
    });

    const hidden = within(container).getByText(SWITCH, {
      selector: ".ds.filter-button-panel button *",
    });
    expect(hidden).not.toBeVisible();
    expect(
      within(container).getByRole("combobox", { name: "Filter items" }),
    ).toHaveFocus();
  });
});
