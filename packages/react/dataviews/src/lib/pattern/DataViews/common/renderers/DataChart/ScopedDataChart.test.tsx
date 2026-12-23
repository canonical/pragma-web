import {
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import { machines } from "@canonical/dataviews-core/testing";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createFacetedFleet } from "../../../../../../../testing/index.js";
import ScopedDataChart from "./ScopedDataChart.js";

describe("ScopedDataChart", () => {
  it("captions the chart by the names it is handed", () => {
    render(
      <ScopedDataChart
        provider={createFacetedFleet()}
        type="bar"
        field="status"
        messages={resolveMessages()}
        names={resolveLabels(machines, { fields: { status: "State" } })}
      />,
    );
    expect(screen.getByRole("figure", { name: "State" })).toBeInTheDocument();
  });
});
