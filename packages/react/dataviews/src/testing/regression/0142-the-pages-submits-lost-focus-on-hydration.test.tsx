/**
 * Regression: a reader on one of the pagination's submits keeps a control as
 * scripts take over.
 *
 * Before the fix, the buttons that send a server's page size and page were
 * hidden by the stylesheet once the bar hydrated, and a reader who had tabbed
 * to one in the meantime was left with focus on the page's body. The select
 * the button submits now takes that focus, and only when the button held it.
 *
 * jsdom leaves focus on a button a stylesheet hides, so each case asserts
 * where focus is, never that it left.
 */

import {
  createMachineProvider,
  createRecordingNavigation,
} from "@canonical/dataviews-core/testing";
import { act, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, onTestFinished } from "vitest";
import { buildFleet } from "../../../testing/index.js";
import { DataViewsPagination } from "../../lib/pattern/DataViews/index.js";

/** The bar on the second of three pages, as a server and a client build it. */
const buildBar = () => (
  <DataViewsPagination
    provider={
      createMachineProvider({
        rows: buildFleet(6),
        navigation: createRecordingNavigation({
          href: "/machines?page=2&size=2",
        }).navigation,
      }).provider
    }
    sizes={[2, 5]}
  />
);

describe("regression 0142 — a page submit's focus lost on hydration", () => {
  it.each([
    {
      name: "hands the focus on 'Apply page size' to the size select",
      from: { role: "button", name: "Apply page size" },
      to: { role: "combobox", name: "Items per page" },
    },
    {
      name: "hands the focus on 'Go to page' to the page select",
      from: { role: "button", name: "Go to page" },
      to: { role: "combobox", name: "Page" },
    },
    {
      name: "leaves the focus on a link, which stays",
      from: { role: "link", name: "Next page" },
      to: { role: "link", name: "Next page" },
    },
  ])("$name", async ({ from, to }) => {
    const container = document.createElement("div");
    container.innerHTML = renderToString(buildBar());
    document.body.append(container);
    onTestFinished(() => {
      container.remove();
    });
    const bar = within(container);
    bar.getByRole(from.role, { name: from.name }).focus();

    const root = await act(async () => hydrateRoot(container, buildBar()));
    onTestFinished(() => {
      act(() => {
        root.unmount();
      });
    });

    expect(bar.getByRole(to.role, { name: to.name })).toHaveFocus();
  });
});
