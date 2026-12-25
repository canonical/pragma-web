import type {
  DisplayStatus,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Snippet } from "svelte";
import type { DeclaredColumns } from "../../columns/index.js";
import type { NativeProps, ProviderProps } from "../../types.js";

type OwnProps<TRow extends object, TValues extends object> = {
  /**
   * The list `createColumns` returned, itself and no copy of it: what each
   * card shows, in order. The column `title` names heads the card; the rest
   * are listed beneath it, each under its heading.
   */
  columns: DeclaredColumns<TRow, TValues>;
  /**
   * The id of the column that heads each card and names it: the card, and its
   * checkbox, are named for this column's value. It must be one of `columns`.
   */
  title: string;
  /** The cards' accessible name. */
  label: string;
  /**
   * Draws a checkbox on each card, and one that selects every card on the
   * page, over the provider's selection.
   */
  selectable?: boolean | undefined;
  /**
   * Names a record's card and checkbox, over its title's text. A blank name,
   * or a blank title or one that does not apply, falls back to the record's
   * identity.
   */
  getRowLabel?: ((row: NoInfer<TRow>, rowId: string) => string) | undefined;
  /**
   * What a status says, in place of its message: no cards to draw, or cards
   * that no longer answer the current query. The status is the core's, decided
   * once from the collection's state, as the table's is.
   */
  status?: Snippet<[DisplayStatus]> | undefined;
  /** What columns draw: the list's own `<columns.Content>` parts only. */
  children?: Snippet | undefined;
};

/**
 * Props of the cards, inside a root or over a provider of their own. Every
 * other attribute goes to their `section`, which `label` names.
 *
 * @experimental A prototype that no entry of the package exports: its shape
 * may change, or it may be withdrawn.
 */
export type DataViewsCardsProps<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
  TValues extends object = object,
> = OwnProps<TRow, TValues> &
  ProviderProps<TFields, TRow> &
  NativeProps<
    "section",
    | keyof OwnProps<TRow, TValues>
    | "aria-label"
    | "aria-labelledby"
    | "aria-busy"
  >;
