import { useStorybookApi, useStorybookState } from "storybook/manager-api";
import { vi } from "vitest";

/** The panel area of Storybook's layout, as a test sets it. */
export interface Layout {
  /** Where the panel area is. */
  panelPosition?: "bottom" | "right";
  /** Its height at the bottom; 0 once it is closed. */
  bottomPanelHeight?: number;
  /** Its width at the right; 0 once it is closed. */
  rightPanelWidth?: number;
}

/**
 * Stands in for Storybook's state and API with a picked panel and a panel area, as `storybook/manager-api`
 * mocked with `vi.fn()` for `useStorybookState` and `useStorybookApi`. Whether the panel area is shown is
 * worked out from its size, as Storybook's own `getIsPanelShown` does: closing it by its button, its key or
 * full screen sets its size to 0 and leaves `showPanel` as it was.
 *
 * @param selectedPanel - The panel picked, or none.
 * @param panels - The ids of the panels registered, in order.
 * @param layout - Where the panel area is and its size; at the bottom and open when left out.
 */
export default function standInLayout(
  selectedPanel: string | undefined,
  panels: string[],
  {
    panelPosition = "bottom",
    bottomPanelHeight = 300,
    rightPanelWidth = 0,
  }: Layout = {},
): void {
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
    getElements: () => Object.fromEntries(panels.map((id) => [id, {}])),
    getIsPanelShown: () =>
      (panelPosition === "bottom" && bottomPanelHeight > 0) ||
      (panelPosition === "right" && rightPanelWidth > 0),
  } as never);
}
