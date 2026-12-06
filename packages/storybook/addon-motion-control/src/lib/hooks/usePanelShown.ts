import { useSyncExternalStore } from "react";
import type { Addon_BaseType } from "storybook/internal/types";
import {
  types,
  useStorybookApi,
  useStorybookState,
} from "storybook/manager-api";
import { DESKTOP_QUERY } from "../../constants.js";
import type { UsePanelShownProps, UsePanelShownResult } from "./types.js";

/** Story parameters, as Storybook hands them to a panel to say whether it is switched off. */
type Parameters = Record<string, { disable?: boolean } | undefined>;

/** Follows whether the manager is laid out for a desktop. */
const subscribe = (onChange: () => void): (() => void) => {
  const query = matchMedia(DESKTOP_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const readDesktop = (): boolean => matchMedia(DESKTOP_QUERY).matches;

/** Whether Storybook leaves a panel out for a story, as its own panel area does. */
const isLeftOut = (
  { paramKey, disabled }: Addon_BaseType,
  parameters: Parameters,
): boolean =>
  (paramKey !== undefined && parameters[paramKey]?.disable === true) ||
  disabled === true ||
  (typeof disabled === "function" && disabled(parameters));

/**
 * Says whether an addon panel is the one in view. Storybook draws every panel at once, each told it is
 * active, and only hides the others, so a panel that should do nothing while out of sight asks this instead.
 *
 * On a desktop, the panel area is open, by its size as Storybook measures it (closed by its button, Alt+A or
 * full screen, it has none); on a narrow screen the panels are in a drawer that is drawn only while it is open,
 * so a panel drawn there is in view. And the panel is the one picked, or the first one while none is picked,
 * among those the story does not switch off.
 *
 * @param panel - The id the panel was added under.
 * @returns Whether it is in view.
 */
const usePanelShown = (...[panel]: UsePanelShownProps): UsePanelShownResult => {
  // The state is read so the panel asks again whenever it changes, the panel area's size among it.
  const { selectedPanel } = useStorybookState();
  const api = useStorybookApi();
  const desktop = useSyncExternalStore(subscribe, readDesktop);
  const parameters = (api.getCurrentStoryData()?.parameters ??
    {}) as Parameters;
  const panels = Object.entries(api.getElements(types.PANEL))
    .filter(([, addon]) => !isLeftOut(addon, parameters))
    .map(([id]) => id);
  const picked =
    selectedPanel !== undefined && panels.includes(selectedPanel)
      ? selectedPanel
      : panels.at(0);
  return (!desktop || api.getIsPanelShown()) && picked === panel;
};

export default usePanelShown;
