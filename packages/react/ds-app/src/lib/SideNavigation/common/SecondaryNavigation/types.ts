import type { ComponentProps, ComponentType } from "react";
import type { LinkComponentProps, NavRoot } from "../../types.js";

type OwnProps = {
  /** The pane's title, also the name of its navigation landmark. */
  title: string;
  /** Root whose direct children render as the pane's groups. */
  root: NavRoot;
  /** Component used to render navigable items. Defaults to `"a"`. */
  LinkComponent?: ComponentType<LinkComponentProps> | "a";
  /** Live current location; resolves the active item. */
  currentUrl?: string;
};

export type SecondaryNavigationProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
