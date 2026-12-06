import {
  types,
  useStorybookApi,
  useStorybookState,
} from "storybook/manager-api";
import type { UsePanelShownProps, UsePanelShownResult } from "./types.js";

/**
 * Says whether an addon panel is the one in view. Storybook draws every panel at once, each told it is
 * active, and only hides the others, so a panel that should do nothing while out of sight asks this instead:
 * the panel area is shown, by its size as Storybook measures it (closed by its button, its key or full
 * screen, it has none), and this panel is the one picked in it, or the first one while none is picked.
 *
 * @param panel - The id the panel was added under.
 * @returns Whether it is in view.
 */
const usePanelShown = (...[panel]: UsePanelShownProps): UsePanelShownResult => {
  // The state is read so the panel asks again whenever it changes, the panel area's size among it.
  const { selectedPanel } = useStorybookState();
  const api = useStorybookApi();
  const panels = Object.keys(api.getElements(types.PANEL));
  const picked =
    selectedPanel !== undefined && panels.includes(selectedPanel)
      ? selectedPanel
      : panels.at(0);
  return api.getIsPanelShown() && picked === panel;
};

export default usePanelShown;
