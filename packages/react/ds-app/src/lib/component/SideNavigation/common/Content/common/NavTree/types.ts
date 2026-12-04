import type { ComponentProps, ComponentType } from "react";
import type { LinkComponentProps, NavRoot } from "../../../../types.js";
import type { DrillDown } from "../../../Item/common/Expandable/types.js";

type OwnProps = {
  onDrillDown?: (page: DrillDown) => boolean;
  /** Root NavItem whose direct children (level-1 groups) are rendered. */
  root: NavRoot;
  /** Live current location; resolves and keeps the active item in sync. */
  currentUrl?: string;
  /** Component used to render navigable items. Defaults to `"a"`. */
  LinkComponent?: ComponentType<LinkComponentProps> | "a";
  /** Key of the entry whose secondary navigation pane is showing. */
  secondaryKey?: string;
  /** id of the secondary navigation pane, for its opener's `aria-controls`. */
  secondaryId?: string;
  /** Called with an entry's key when its secondary navigation opener is activated. */
  onSecondaryToggle?: (key: string) => void;
};

export type NavTreeProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps>;
