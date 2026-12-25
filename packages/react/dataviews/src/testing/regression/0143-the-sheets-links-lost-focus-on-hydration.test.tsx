/**
 * Regression: a reader on a link of the query bar's open sheet keeps focus as
 * scripts take over.
 *
 * A server's sheet opens before scripts run, and removes each clause and
 * clears them all by links. Before the fix, those were replaced by buttons
 * once the sheet hydrated, and a reader who had tabbed to one in the meantime
 * was left with focus on the page's body. Each button now takes its own
 * link's focus: two refused filters on one field have clear links of one name,
 * and the one read is the one that keeps it.
 */

import {
  createMachineProvider,
  createRecordingNavigation,
} from "@canonical/dataviews-core/testing";
import { act, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished } from "vitest";
import {
  DataViews,
  DataViewsQueryBar,
} from "../../lib/pattern/DataViews/index.js";

/** The bar over a standing filter and two refused ones on one field. */
const buildBar = () => (
  <DataViews
    provider={
      createMachineProvider({
        navigation: createRecordingNavigation({
          href: "/machines?status=running&cores__gte=x&cores__lte=y",
        }).navigation,
      }).provider
    }
  >
    <DataViewsQueryBar />
  </DataViews>
);

describe("regression 0143 — a sheet link's focus lost on hydration", () => {
  it.each([
    { name: "Remove status is running", at: 0, of: 1 },
    { name: "Clear cores", at: 0, of: 2 },
    { name: "Clear cores", at: 1, of: 2 },
    { name: "Clear all", at: 0, of: 1 },
  ])(
    "keeps the focus on '$name', link $at of $of, as it becomes a button",
    async ({ name, at, of }) => {
      const container = document.createElement("div");
      container.innerHTML = renderToString(buildBar());
      document.body.append(container);
      onTestFinished(() => {
        container.remove();
      });
      const dialog = within(container).getByRole<HTMLDialogElement>("dialog", {
        hidden: true,
      });
      dialog.open = true;
      // The filters form below the chips has clear links of its own.
      const listInSheet = (role: "link" | "button") =>
        within(dialog)
          .getAllByRole(role, { name })
          .filter((control) => control.closest(".filters") === null);
      const links = listInSheet("link");
      expect(links).toHaveLength(of);
      links.at(at)?.focus();

      const root = await act(async () => hydrateRoot(container, buildBar()));
      onTestFinished(() => {
        act(() => {
          root.unmount();
        });
      });

      expect(listInSheet("button").at(at)).toHaveFocus();
    },
  );
});
