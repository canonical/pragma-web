/**
 * The settings menu's contract: the columns it lists, the changes each
 * takes, its facts, and where each change leads without scripting.
 */

import type { ReactNode } from "react";
import type { WithDropdownMenuProps } from "../../common/DropdownButtonStandIn/index.js";
import type { IconButtonStandInProps } from "../../common/IconButtonStandIn/index.js";

/** One change to one column that the table's menus offer. */
export type ColumnChange = "hide" | "show" | "move-left" | "move-right";

/** Which changes a column takes now, each true where it would do something. */
export type ColumnOffers = Readonly<Record<ColumnChange, boolean>>;

/** A column as the settings menu names it. */
export type SettingsMenuColumn = {
  /** The column's id, which keys its items. */
  readonly id: string;
  /** The column's heading, which names its items. */
  readonly header?: ReactNode;
  /** False where the column is always shown. */
  readonly hideable?: boolean | undefined;
};

/** One declared column as the settings menu offers it. */
export type ColumnSetting = {
  readonly column: SettingsMenuColumn;
  /** Whether the arrangement in force hides the column. */
  readonly hidden: boolean;
  /**
   * Which changes the column takes now, each true only where it would change
   * the arrangement: never hiding the last column shown or one declared
   * `hideable: false`, never moving a hidden column or one past either end.
   */
  readonly offers: ColumnOffers;
};

/**
 * Where every change leads without scripting — the same query, carrying the
 * arrangement the change leaves, as `?query` — spelled over one reading of
 * the query.
 */
export type SettingsDestinations = {
  /**
   * Each change a column takes, keyed `<change>:<column id>`; a change that
   * would leave the arrangement as it is has none.
   */
  readonly changes: ReadonlyMap<string, string>;
  /** Where a reset leads: the same query, carrying no arrangement. */
  readonly reset: string;
};

/**
 * The facts and commands the table's settings menu draws from, which the
 * table's settings cell hands it.
 */
export type SettingsMenuFacts = {
  /** Every declared column, in the arrangement's order, hidden ones included. */
  readonly settings: readonly ColumnSetting[];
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
  /**
   * Where every change and the reset lead without scripting, or null where
   * the provider has no location to lead to. Read only before scripts run.
   */
  readonly listDestinations: () => SettingsDestinations | null;
};

/**
 * Props of `DataTable.SettingsMenu`: an icon button's, less its content,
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
