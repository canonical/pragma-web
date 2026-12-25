import type { DisplayStatus } from "@canonical/dataviews-core";
import type { DeclaredColumns } from "../../columns/index.js";
import type { ProvidedProps, Renderable } from "../../types.js";

/**
 * Properties of the cards, inside a root or over a provider of their own.
 *
 * No template checks a property, so the cards check when they draw, and
 * throw: without a `label`; over `columns` that `createColumns` did not make,
 * a copy of its list included, or declared for another collection than their
 * provider's; and with a `titleColumn` that names none of the columns.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export type DataViewsCardsProps = ProvidedProps & {
  /**
   * What each card shows, in order: the list `createColumns` returned, itself
   * and no copy of it. The column `titleColumn` names heads the card; the rest
   * are listed beneath it, each under its heading. Undefined until the page has
   * them: the cards wait, and leave a server's markup as it is. Property only.
   */
  columns: DeclaredColumns<never> | undefined;
  /**
   * The id of the column that heads each card and names it: the card, and its
   * checkbox, are named for this column's value. The element's own `title` is
   * the platform's tooltip, so the column is named by another property.
   * Attribute `title-column`.
   */
  titleColumn: string;
  /**
   * The cards' accessible name: without one they throw when they draw.
   * Attribute `label`.
   */
  label: string;
  /**
   * Draws a checkbox on each card, and one that selects every card on the page,
   * over the provider's selection. Attribute `selectable`, reflected.
   */
  selectable?: boolean;
  /**
   * Names a record's card and checkbox, over its title's text; a blank name
   * counts as none. Compared by identity, so define it once. An element knows
   * no record type, so annotate the parameter. Property only.
   */
  getRowLabel?: ((record: never, rowId: string) => string) | undefined;
  /** What a status says, in place of its message. Property only. */
  renderStatus?: ((status: DisplayStatus) => Renderable) | undefined;
};
