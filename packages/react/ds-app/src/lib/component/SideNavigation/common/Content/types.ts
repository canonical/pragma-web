import type { ComponentProps, ComponentType } from "react";
import type { LinkComponentProps, NavRoot } from "../../types.js";
import type { ContextSwitcherProps } from "../ContextSwitcher/types.js";

import type { DrillDown } from "../Item/common/Expandable/types.js";

type OwnProps = {
  onDrillDown?: (page: DrillDown) => boolean;
  childRows?: DrillDown["rows"];
  /** Root whose direct children render as groups — see NavRoot. */
  root?: NavRoot;
  /** The context switcher, rendered before the `<nav>` landmark. Omitted renders none. */
  contextSwitcher?: ContextSwitcherProps;
  /** Component used to render navigable items. Defaults to `"a"`. */
  LinkComponent?: ComponentType<LinkComponentProps> | "a";
  /** Live current location; resolves and keeps the active item in sync. */
  currentUrl?: string;
  /** The `<nav>` landmark's name. */
  "aria-label"?: string;
  /** Key of the entry whose secondary navigation pane is showing. */
  secondaryKey?: string;
  /** id of the secondary navigation pane, for its opener's `aria-controls`. */
  secondaryId?: string;
  /** Called with an entry's key when its secondary navigation opener is activated. */
  onSecondaryToggle?: (key: string) => void;
};

/** The native attributes go to the region's root `<div>`; `aria-label` to the `<nav>`. */
export type ContentProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
