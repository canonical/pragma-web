import {
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import { machineCollection } from "@canonical/dataviews-core/testing";
import { describe, expect, it } from "vitest";
import { drawTemplate } from "../../../../../testing/index.js";
import renderBarDrawing from "./renderBarDrawing.js";
import renderRangeDrawing from "./renderRangeDrawing.js";

const messages = resolveMessages(undefined);
const names = resolveLabels(machineCollection, undefined);

describe("the chart's drawings", () => {
  it("draws a bar for each counted value, in the svg namespace, and every count in a table", () => {
    const drawing = drawTemplate(
      renderBarDrawing({
        label: "Machines by status",
        field: "status",
        values: [
          { value: "running", count: { kind: "exact", value: 6 } },
          { value: "failed", count: { kind: "exact", value: 0 } },
          { value: "pending", count: { kind: "unknown" } },
        ],
        hidden: false,
        messages,
        names,
      }),
    );
    const chart = drawing.querySelector("svg");

    expect(chart?.getAttribute("role")).toBe("img");
    expect(chart?.getAttribute("aria-label")).toBe(
      "Machines by status: a bar chart of how many records hold each value",
    );
    // A value no record holds, or the source did not count, has no bar.
    expect(chart?.querySelectorAll("path.bar")).toHaveLength(1);
    expect(chart?.querySelector("path.bar")?.namespaceURI).toBe(
      "http://www.w3.org/2000/svg",
    );
    expect(drawing.querySelector("caption")?.textContent).toBe(
      "Machines by status, as a table",
    );
    expect(
      [...drawing.querySelectorAll("tbody tr")].map((row) => row.textContent),
    ).toEqual(["running6", "failed0", "pendingNot counted"]);
    expect(drawing.querySelector(".drawing")?.hasAttribute("aria-hidden")).toBe(
      false,
    );
  });

  it("draws a range as a band between its two ends, on an axis that reaches the declared bounds", () => {
    const drawing = drawTemplate(
      renderRangeDrawing({
        label: "Cores",
        min: 2,
        max: 64,
        lowerBound: 0,
        upperBound: undefined,
        hidden: true,
        messages,
      }),
    );

    expect(drawing.querySelector("svg")?.getAttribute("aria-label")).toBe(
      "Cores: a range chart from 2 to 64",
    );
    expect(drawing.querySelector(".tick")?.textContent).toBe("0");
    expect(drawing.querySelectorAll("circle.marker")).toHaveLength(2);
    expect(
      Number(drawing.querySelector("rect.band")?.getAttribute("width")),
    ).toBeGreaterThan(0);
    expect(
      [...drawing.querySelectorAll("tbody tr")].map((row) => row.textContent),
    ).toEqual(["Lowest2", "Highest64"]);
    // Out of date: kept in view, and from assistive technology.
    expect(drawing.querySelector(".drawing")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
  });
});
