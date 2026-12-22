import { describe, expect, it } from "vitest";
import computeStripRoom from "./computeStripRoom.js";
import { HEADING_HEIGHT } from "./constants.js";
import layout from "./layout.js";
import { analysePlan } from "./plan.js";
import rescale from "./rescale.js";

// Two heading strips, with 100 pixels of tasks under the first.
const strips = [0, HEADING_HEIGHT + 100];

describe("rescale", () => {
  it("scales a height with the zoom where no strip stands above it", () => {
    expect(rescale(120, [], 1, 0.5)).toBe(60);
    expect(rescale(60, [], 0.5, 1.5)).toBe(180);
  });
  it("returns the height it was given when the zoom does not change", () => {
    for (const zoom of [0.25, 1, 1.75])
      expect(rescale(87, strips, zoom, zoom)).toBeCloseTo(87);
  });
  it("keeps a strip at the height of its heading below 100%", () => {
    // The second strip starts after one heading and half of the tasks.
    expect(rescale(strips[1], strips, 1, 0.5)).toBe(HEADING_HEIGHT + 50);
    // A task 40 pixels under the second heading follows at half the distance.
    expect(rescale(strips[1] + HEADING_HEIGHT + 40, strips, 1, 0.5)).toBe(
      2 * HEADING_HEIGHT + 50 + 20,
    );
  });
  it("scales a strip with the tasks above 100%", () => {
    expect(rescale(strips[1], strips, 1, 2)).toBe(2 * strips[1]);
  });
  it("keeps a point inside a heading at the same share of the heading", () => {
    const middle = HEADING_HEIGHT / 2;
    expect(rescale(middle, strips, 1, 0.5)).toBe(middle);
    expect(rescale(middle, strips, 1, 2)).toBe(2 * middle);
  });
  it("returns to the height it started from through any zoom", () => {
    for (const zoom of [0.25, 0.5, 1.75])
      for (const offset of [0, 12, 30, 95, 130, 145, 260])
        expect(
          rescale(rescale(offset, strips, 1, zoom), strips, zoom, 1),
        ).toBeCloseTo(offset);
  });
  it("puts every task where the layout draws it at that zoom", () => {
    const { graph, tasks } = analysePlan([
      { id: "A", label: "Agree", band: "Design" },
      { id: "B", label: "Build", band: "Product", needs: ["A"] },
      { id: "C", label: "Launch", band: "Release", needs: ["B"] },
    ]);
    if (!graph) throw new Error("No graph");
    const diagram = layout(graph, tasks);
    expect(diagram.strips).toHaveLength(3);
    for (const zoom of [0.25, 0.5, 1, 1.75]) {
      const room = computeStripRoom(zoom);
      for (const { y } of diagram.nodes.values()) {
        const drawn = (y + diagram.countStripsAbove(y) * room) * zoom;
        expect(rescale(y, diagram.strips, 1, zoom)).toBeCloseTo(drawn);
        expect(rescale(drawn, diagram.strips, zoom, 1)).toBeCloseTo(y);
      }
    }
  });
});
