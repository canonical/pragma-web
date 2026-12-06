import { useStorybookApi, useStorybookState } from "storybook/manager-api";
import { vi } from "vitest";

/** The panel area of Storybook's layout, and the screen it is on, as a test sets them. */
export interface Layout {
  /** Where the panel area is. */
  panelPosition?: "bottom" | "right";
  /** Its height at the bottom; 0 once it is closed. */
  bottomPanelHeight?: number;
  /** Its width at the right; 0 once it is closed. */
  rightPanelWidth?: number;
  /** Whether the screen is wide enough for Storybook's desktop layout. */
  desktop?: boolean;
  /** The parameters of the story in view. */
  parameters?: Record<string, unknown>;
}

/**
 * Stands in for Storybook's state and API with a picked panel and a panel area, as `storybook/manager-api`
 * mocked with `vi.fn()` for `useStorybookState` and `useStorybookApi`, and for the screen's width. Whether the
 * panel area is shown is worked out from its size, as Storybook's own `getIsPanelShown` does: closing it by its
 * button, Alt+A or full screen sets its size to 0 and leaves `showPanel` as it was.
 *
 * @param selectedPanel - The panel picked, or none.
 * @param panels - The ids of the panels registered, in order, or the panels by id, with their `paramKey` or
 * `disabled`.
 * @param layout - Where the panel area is, its size, the screen and the story's parameters; at the bottom,
 * open, on a desktop, with no parameters when left out.
 */
export default function standInLayout(
  selectedPanel: string | undefined,
  panels: string[] | Record<string, object>,
  {
    panelPosition = "bottom",
    bottomPanelHeight = 300,
    rightPanelWidth = 0,
    desktop = true,
    parameters,
  }: Layout = {},
): void {
  vi.stubGlobal("matchMedia", () => ({
    matches: desktop,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.mocked(useStorybookState).mockReturnValue({
    selectedPanel,
    layout: {
      panelPosition,
      bottomPanelHeight,
      rightPanelWidth,
      showPanel: true,
    },
  } as never);
  vi.mocked(useStorybookApi).mockReturnValue({
    getElements: () =>
      Array.isArray(panels)
        ? Object.fromEntries(panels.map((id) => [id, {}]))
        : panels,
    getCurrentStoryData: () =>
      parameters === undefined ? undefined : { parameters },
    getIsPanelShown: () =>
      (panelPosition === "bottom" && bottomPanelHeight > 0) ||
      (panelPosition === "right" && rightPanelWidth > 0),
  } as never);
}
