/**
 * A count's label sat just past the end of its bar, so a long label on a bar
 * filling the axis — "at least 15,000" — ran off the drawing. A label with no
 * room left at the tip is anchored to the far edge instead.
 */

import { createPage } from "@canonical/dataviews-core";
import { buildMachine } from "@canonical/dataviews-core/testing";
import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFacetedManual } from "../../../testing/index.js";
import { DataChart } from "../../lib/pattern/DataViews/common/renderers/DataChart/index.js";

/** The drawing's own width, as the chart's viewBox states it. */
const WIDTH = 480;

describe("regression 0074 — a long count label ran off the drawing", () => {
  it("is anchored to the drawing's far edge, not past it", () => {
    const { provider, source } = createFacetedManual();
    const { container } = render(
      <DataChart
        type="bar"
        provider={provider}
        field="status"
        label="Machines by status"
      />,
    );
    act(() => {
      source.readLatest().deliver({
        status: "succeeded",
        page: createPage({
          rows: [buildMachine("m-1", "alpha")],
          matched: 1,
          facets: {
            status: {
              kind: "values",
              values: [
                { value: "failed", count: { kind: "at-least", value: 15000 } },
                { value: "running", count: { kind: "exact", value: 1 } },
              ],
            },
            cores: { kind: "range", min: 1, max: 1 },
          },
        }),
      });
    });
    const labels = [...container.querySelectorAll(".value")];
    const longest = labels.at(0);
    expect(longest).toHaveTextContent("at least 15,000");
    expect(longest).toHaveAttribute("text-anchor", "end");
    expect(Number(longest?.getAttribute("x"))).toBeLessThanOrEqual(WIDTH);
    // The short bar's label still sits at its tip.
    expect(labels.at(1)).toHaveAttribute("text-anchor", "start");
  });
});
