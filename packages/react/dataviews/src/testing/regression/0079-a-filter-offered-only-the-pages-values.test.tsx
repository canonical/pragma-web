/**
 * A timeline's actor filter offered the actors found on the events it was
 * handed: on a page holding only one actor's events, no other actor could
 * be chosen, though the collection held them. The timeline now draws no
 * filter of its own; the query bar's quick filter beside it offers the
 * source's facet values over the whole matching collection.
 */

import { createPage } from "@canonical/dataviews-core";
import { countExactly } from "@canonical/dataviews-core/testing";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ACTIVITY_MAPPING } from "../../../testing/activities.js";
import activity from "../../../testing/activity.js";
import createActivityProvider from "../../../testing/createActivityProvider.js";
import { DataViewsTimeline } from "../../lib/_work_in_progress/DataViews/common/index.js";
import DataViewsQueryBar from "../../lib/pattern/DataViews/common/controls/DataViewsQueryBar/DataViewsQueryBar.js";
import DataViews from "../../lib/pattern/DataViews/Provider.js";

describe("a page holding one actor's events", () => {
  it("offers every actor the collection holds", async () => {
    const { provider } = createActivityProvider({
      answer: () =>
        createPage({
          rows: [activity("a-1", 1, "jane")],
          matched: 3,
          facets: {
            actor: {
              kind: "values",
              values: [
                { value: "jane", count: countExactly(1) },
                { value: "john", count: countExactly(2) },
              ],
            },
          },
        }),
    });
    render(
      <DataViews provider={provider} labels={{ fields: { actor: "Actor" } }}>
        <DataViewsQueryBar quickFilters={["actor"]} />
        <DataViewsTimeline mapping={ACTIVITY_MAPPING} label="Activity" />
      </DataViews>,
    );
    const timeline = screen.getByRole("region", { name: "Activity" });
    expect(within(timeline).getAllByRole("listitem")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Actor" }));
    const offered = await screen.findAllByRole("checkbox", { hidden: true });
    expect(offered.map((box) => box.getAttribute("value"))).toEqual([
      "jane",
      "john",
    ]);
  });
});
