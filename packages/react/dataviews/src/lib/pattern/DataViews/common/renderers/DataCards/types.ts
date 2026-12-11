import type {
  DataViewsLabels,
  DataViewsMessages,
  DataViewsProvider,
  DisplayStatus,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ResolvedLabels } from "@canonical/dataviews-core/bindings";
import type { ComponentProps, ReactNode } from "react";
import type { DisplayField } from "../../../../../common/index.js";
import type { ConnectedColumns } from "../../../types.js";

type OwnProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> = {
  /** The provider owning this collection's query, result and selection. */
  readonly provider: DataViewsProvider<TFields, TRow>;
  /**
   * The fields each card shows, in order. The one `title` names heads the
   * card; the rest are listed beneath it, each under its heading.
   */
  readonly fields: readonly DisplayField<NoInfer<TRow>>[];
  /**
   * The id of the field that heads each card and names it: the card, and its
   * selection checkbox, are named for this field's value. It must be one of
   * `fields`.
   */
  readonly title: string;
  /** The cards' accessible name. */
  readonly label: string;
  /**
   * Offer a checkbox on each card, and one selecting every card on the page,
   * backed by the provider's selection.
   */
  readonly selectable?: boolean;
  /**
   * Names one record, for its card and checkbox. Defaults to its title's
   * text; a blank name, or a blank or inapplicable title, falls back to its
   * identity. Read by identity: a new function renames every card.
   */
  readonly getRowLabel?: (row: TRow, rowId: string) => string;
  /**
   * Replaces the default text of a status: no cards to render, or cards that
   * no longer answer the current query. The status is the core's, decided
   * once from the collection's state, as the table's is.
   */
  readonly renderStatus?: (status: DisplayStatus) => ReactNode;
  /**
   * The words the cards render, over English. Standalone cards are their own
   * root and take them here; the connected cards take their root's.
   */
  readonly messages?: Partial<DataViewsMessages>;
  /** The names of the collection's data, in the reader's language. */
  readonly labels?: DataViewsLabels<TFields>;
};

/**
 * DataCards props. The root is a `section` named by `label`, so it extends
 * native section props, less the ones the cards own: `children`, because
 * their content is the records, which they render themselves; and
 * `aria-label`, `aria-labelledby` and `aria-busy`, which they set from what
 * they know.
 *
 * @experimental Pre-release: a work-in-progress spike, not admitted to the
 * package root; its shape may change or it may be withdrawn.
 */
export type DataCardsProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = OwnProps<TFields, TRow> &
  Omit<
    ComponentProps<"section">,
    | keyof OwnProps<TFields, TRow>
    | "children"
    | "aria-label"
    | "aria-labelledby"
    | "aria-busy"
  >;

/**
 * Props of the connected cards: the cards' own, less the provider and the
 * words, which come from the enclosing root. Fields from `createColumns`
 * type `TRow`; plain fields read `RowRecord`.
 *
 * @experimental Pre-release: a work-in-progress spike, not admitted to the
 * package root; its shape may change or it may be withdrawn.
 */
export type DataViewsDataCardsProps<TRow extends object = RowRecord> = Omit<
  DataCardsProps<readonly SchemaFieldDefinition[], NoInfer<TRow>>,
  "provider" | "messages" | "labels" | "fields"
> & {
  /** The fields each card shows, in order. */
  readonly fields: ConnectedColumns<TRow, DisplayField<NoInfer<TRow>>>;
};

/**
 * Props of the body within its UI scope: the part's own, with its words
 * and names resolved. Never exported from the package.
 */
export type ScopedDataCardsProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Omit<DataCardsProps<TFields, TRow>, "messages" | "labels"> & {
  /** Every message the part renders, resolved. */
  readonly messages: DataViewsMessages;
  /** The names the part gives the data, resolved. */
  readonly names: ResolvedLabels;
};
