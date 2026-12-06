import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import standInLayout, { type Layout } from "../../testing/standInLayout.js";
import usePanelShown from "./usePanelShown.js";

// The manager's state belongs to a running Storybook; here it is stood in for.
vi.mock("storybook/manager-api", () => ({
  types: { PANEL: "panel" },
  useStorybookApi: vi.fn(),
  useStorybookState: vi.fn(),
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Says whether the motion panel is in view, with the panel picked, the layout and the panels there are. */
const readShown = (
  selectedPanel: string | undefined,
  layout?: Layout,
  panels: string[] | Record<string, object> = ["first", "motion"],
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
  it("is false once the panel area is closed, by its button, Alt+A or full screen, which leave it no size", () => {
    expect(readShown("motion", { bottomPanelHeight: 0 })).toBe(false);
    expect(
      readShown("motion", {
        panelPosition: "right",
        rightPanelWidth: 0,
        bottomPanelHeight: 300,
      }),
    ).toBe(false);
  });
  it("is true on a narrow screen, whose drawer is drawn only while open, whatever size the desktop area was left at", () => {
    expect(readShown("motion", { desktop: false, bottomPanelHeight: 0 })).toBe(
      true,
    );
    expect(readShown("first", { desktop: false })).toBe(false);
  });
  it("asks again when the screen crosses the desktop width", () => {
    let wide = true;
    let changed = (): void => {};
    const stopped = vi.fn();
    standInLayout("motion", ["first", "motion"], { bottomPanelHeight: 0 });
    vi.stubGlobal("matchMedia", () => ({
      get matches() {
        return wide;
      },
      addEventListener: (_type: string, listener: () => void) => {
        changed = listener;
      },
      removeEventListener: stopped,
    }));
    const { result, unmount } = renderHook(() => usePanelShown("motion"));
    expect(result.current).toBe(false);
    wide = false;
    act(() => changed());
    expect(result.current).toBe(true);
    unmount();
    expect(stopped).toHaveBeenCalled();
  });
  it("is false while another panel is picked", () => {
    expect(readShown("first")).toBe(false);
  });
  it("takes the first panel while none, or one that is not there, is picked", () => {
    expect(readShown(undefined)).toBe(false);
    expect(readShown("gone")).toBe(false);
    expect(readShown(undefined, {}, ["motion"])).toBe(true);
  });
  it("counts only the panels the story does not switch off, as Storybook's panel area does", () => {
    const panels = {
      first: { paramKey: "first" },
      second: { disabled: true },
      third: { disabled: (parameters: { off?: boolean }) => parameters.off },
      motion: {},
    };
    const parameters = { first: { disable: true }, off: true };
    expect(readShown(undefined, { parameters }, panels)).toBe(true);
    expect(readShown("first", { parameters }, panels)).toBe(true);
    expect(readShown(undefined, {}, panels)).toBe(false);
  });
});
