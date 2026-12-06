import { renderHook } from "@testing-library/react";
import { useStorybookApi, useStorybookState } from "storybook/manager-api";
import { describe, expect, it, vi } from "vitest";
import usePanelShown from "./usePanelShown.js";

// The manager's state belongs to a running Storybook; here it is stood in for.
vi.mock("storybook/manager-api", () => ({
  types: { PANEL: "panel" },
  useStorybookApi: vi.fn(),
  useStorybookState: vi.fn(),
}));

const PANELS = { first: {}, motion: {} };

/** Says whether the motion panel is in view, with the panel picked and whether the panel area is shown. */
const readShown = (selectedPanel: string | undefined, showPanel = true) => {
  vi.mocked(useStorybookApi).mockReturnValue({
    getElements: () => PANELS,
  } as never);
  vi.mocked(useStorybookState).mockReturnValue({
    selectedPanel,
    layout: { showPanel },
  } as never);
  return renderHook(() => usePanelShown("motion")).result.current;
};

describe("usePanelShown", () => {
  it("is true for the panel picked, while the panel area is shown", () => {
    expect(readShown("motion")).toBe(true);
    expect(readShown("motion", false)).toBe(false);
  });
  it("is false while another panel is picked", () => {
    expect(readShown("first")).toBe(false);
  });
  it("takes the first panel while none, or one that is not there, is picked", () => {
    expect(readShown(undefined)).toBe(false);
    expect(readShown("gone")).toBe(false);
    vi.mocked(useStorybookApi).mockReturnValue({
      getElements: () => ({ motion: {} }),
    } as never);
    vi.mocked(useStorybookState).mockReturnValue({
      selectedPanel: undefined,
      layout: { showPanel: true },
    } as never);
    expect(renderHook(() => usePanelShown("motion")).result.current).toBe(true);
  });
});
