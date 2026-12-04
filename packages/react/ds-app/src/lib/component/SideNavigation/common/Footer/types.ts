import type { ComponentProps, ComponentType } from "react";
import type { FooterRoot, LinkComponentProps } from "../../types.js";
import type { DrillDown } from "../Item/common/Expandable/types.js";

type OwnProps = {
  onDrillDown?: (page: DrillDown) => boolean;
  /** The footer's items — the footer's only data surface. See FooterRoot. */
  root?: FooterRoot;
  /** Component used to render navigable items. Defaults to `"a"`. */
  LinkComponent?: ComponentType<LinkComponentProps> | "a";
  /** Live current location; resolves the active row and seeds expandables. */
  currentUrl?: string;
  /**
   * Whether the rail is expanded. Collapsed, each top-level leaf row shows
   * its label in a tooltip. Defaults to `true`.
   */
  expanded?: boolean;
};

export type FooterProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps>;
