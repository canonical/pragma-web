/** The settings menu's contract: the columns it lists, and its facts. */

import type {
  ArrangedSetting,
  ColumnBase,
  ColumnChange,
  ColumnControls,
} from "@canonical/dataviews-core/bindings";
import type { ReactNode } from "react";
import type { WithDropdownMenuProps } from "../../common/DropdownButtonStandIn/index.js";
import type { IconButtonStandInProps } from "../../common/IconButtonStandIn/index.js";

/** A column as the settings menu names it. */
export type SettingsMenuColumn = ColumnBase & {
  /** The column's heading, which names its items. */
  readonly header: ReactNode;
};

/**
 * The facts and commands the table's settings menu draws from, which the
 * table's settings cell hands it.
 */
export type SettingsMenuFacts = {
  /** Every declared column, in the arrangement's order, hidden ones included. */
  readonly settings: readonly Pick<
    ArrangedSetting<SettingsMenuColumn>,
    "column" | "items"
  >[];
  /** Whether a reset would change the viewer's own layer. */
  readonly resettable: boolean;
  /**
   * Why no item can be chosen yet, shown first, every item disabled; null
   * while the columns can change.
   */
  readonly reason: string | null;
  /** Whether scripts have taken over; before then the items are links. */
  readonly hydrated: boolean;
  /** Apply one change to one column. One identity while the table holds. */
  readonly onChange: (columnId: string, change: ColumnChange) => void;
  /** Return to the arrangement beneath the viewer's own changes. */
  readonly onReset: () => void;
  /** Whether the items lead anywhere before scripts run. */
  readonly linked: boolean;
  /** Where a change, or the reset, leads. Read only before scripts run. */
  readonly spellHref: ColumnControls["spellHref"];
};

/**
 * Props of `DataTableSettingsMenu`: an icon button's, less its content,
 * state and name, which the menu owns, and the keys its menu sets.
 * `className` merges with its own.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataTableSettingsMenuProps = Omit<
  WithDropdownMenuProps<IconButtonStandInProps>,
  | "items"
  | "onSelect"
  | "label"
  | "labelledBy"
  | "children"
  | "icon"
  | "importance"
  | "disabled"
  | "aria-label"
  | "aria-labelledby"
>;
