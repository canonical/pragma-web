import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import standInLayout, { type Layout } from "../../testing/standInLayout.js";
import usePanelShown from "./usePanelShown.js";

// The manager's state belongs to a running Storybook; here it is stood in for.
vi.mock("storybook/manager-api", () => ({
  types: { PANEL: "panel" },
  useStorybookApi: vi.fn(),
  useStorybookState: vi.fn(),
}));

/** Says whether the motion panel is in view, with the panel picked, the panels there are and the layout. */
const readShown = (
  selectedPanel: string | undefined,
  layout?: Layout,
  panels = ["first", "motion"],
) => {
  standInLayout(selectedPanel, panels, layout);
  return renderHook(() => usePanelShown("motion")).result.current;
};

describe("usePanelShown", () => {
  it("is true for the panel picked, while the panel area has a size, at the bottom or the right", () => {
    expect(readShown("motion")).toBe(true);
    expect(
      readShown("motion", { panelPosition: "right", rightPanelWidth: 400 }),
    ).toBe(true);
  });
  it("is false once the panel area is closed, by its button, its key or full screen, which leave it no size", () => {
    expect(readShown("motion", { bottomPanelHeight: 0 })).toBe(false);
    expect(
      readShown("motion", {
        panelPosition: "right",
        rightPanelWidth: 0,
        bottomPanelHeight: 300,
      }),
    ).toBe(false);
  });
  it("is false while another panel is picked", () => {
    expect(readShown("first")).toBe(false);
  });
  it("takes the first panel while none, or one that is not there, is picked", () => {
    expect(readShown(undefined)).toBe(false);
    expect(readShown("gone")).toBe(false);
    expect(readShown(undefined, {}, ["motion"])).toBe(true);
  });
});
