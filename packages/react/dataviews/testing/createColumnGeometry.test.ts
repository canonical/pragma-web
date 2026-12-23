import { describe, expect, it } from "vitest";
import createColumnGeometry from "./createColumnGeometry.js";

describe("createColumnGeometry", () => {
  it("declares the columns' widths, and follows the ones kept", () => {
    const { layout, interaction, preferences } = createColumnGeometry([
      { id: "name", sizing: { kind: "fixed", px: 80 } },
    ]);
    expect(interaction.state.get().status).toBe("idle");
    preferences.arrange({ "table.t.width.name": 90 });
    expect(layout.get()).toEqual({
      declared: { name: { kind: "fixed", px: 80 } },
      overrides: { name: { kind: "fixed", px: 90 } },
    });
  });
});
