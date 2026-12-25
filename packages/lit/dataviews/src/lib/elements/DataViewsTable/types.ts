import type { DisplayStatus } from "@canonical/dataviews-core";
import type { DeclaredColumns } from "../../columns/index.js";
import type { ProvidedProps, Renderable } from "../../types.js";
import type { DataTableVirtualization } from "../../virtualization/index.js";

/**
 * Properties of the table, inside a root or over a provider of its own.
 *
 * No template checks a property, so the table checks when it draws, and throws:
 * without a `label`; over `columns` that `createColumns` did not make, a copy
 * of its list included, or declared for another collection than its
 * provider's, which the core's own check refuses; and with `settings` and no
 * `id` on the element.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsTableProps = ProvidedProps & {
  /**
   * The columns, in declared order: the list `createColumns` returned, itself.
   * Anything else, a copy included, throws when the table draws, and so does a
   * list declared over another collection than the provider's, which names its
   * fields. Undefined until the page has them: the table waits, and leaves a
   * server's markup as it is. Property only.
   */
  columns: DeclaredColumns<never> | undefined;
  /**
   * The table's accessible name: without one the table throws when it draws.
   * Attribute `label`.
   */
  label: string;
  /**
   * Draws a leading column of checkboxes over the provider's selection.
   * Attribute `selectable`, reflected.
   */
  selectable?: boolean;
  /**
   * Names a record's checkbox, and its row where a column heads it, over the
   * row header's text; a blank name counts as none. Compared by identity, so
   * define it once. An element knows no record type, so annotate the parameter:
   * a wrong one is not refused, and reads undefined. Property only.
   */
  getRowLabel?: ((record: never, rowId: string) => string) | undefined;
  /** What a status says, in place of its message. Property only. */
  renderStatus?: ((status: DisplayStatus) => Renderable) | undefined;
  /**
   * Mounts only the rows near the viewport, from `virtualizeRows`. Property
   * only.
   */
  virtualization?: DataTableVirtualization | undefined;
  /**
   * Draws the settings cell, and `ds-data-table-settings-menu` in it: the page
   * imports the menu's entry, or the cell stays empty. With `settings` and no
   * `id` on the element the table throws when it draws. Attribute `settings`,
   * reflected.
   */
  settings?: boolean;
};
