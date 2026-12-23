import type {
  DataViewsLabels,
  DataViewsMessages,
  DataViewsProvider,
  FilterHandles,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ResolvedLabels } from "@canonical/dataviews-core/bindings";
import type { ReactElement, ReactNode, RefObject } from "react";
import type { AnnouncerHandle, AnnouncerTopic } from "../../common/index.js";
import type {
  ActionBar,
  ConnectedDataTable,
  Filters,
  Pagination,
  SavedViews,
  Search,
  SortPanel,
} from "./common/index.js";
import type { DeclaredColumns } from "./common/renderers/DataTable/index.js";

type OwnProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> = {
  /** The provider created by `createDataViewsProvider` for this collection. */
  readonly provider: DataViewsProvider<TFields, TRow>;
  /**
   * The words every part of the root renders and announces, over the English
   * record: any of them, or all. A whole replacement annotated as
   * `DataViewsMessages` fails to compile while it misses one. Held while its
   * members stay the same, so an object of strings written inline costs
   * nothing; a worded message written inline is a new function on every
   * render, and every part that reads it renders again, so define those once
   * — at module scope, or held by the application.
   */
  readonly messages?: Partial<DataViewsMessages>;
  /**
   * The names of the collection's data, in the reader's language: the
   * records' noun, each field's label and each option's, over what the
   * collection declares. Held while its members stay the same: a
   * `noun.counted` written inline is a new function, so new labels, on every
   * render, and every part that names the data renders again. Define it once.
   */
  readonly labels?: DataViewsLabels<TFields>;
  /** The composition's children; optional for host-specific shells. */
  readonly children?: ReactNode;
};

/**
 * Props of the DataViews root. A context mount, not a DOM element.
 *
 * The record type travels with the provider: a provider built for a row
 * type mounts as itself rather than as the widest record shape, which the
 * channel's own invariance would otherwise refuse.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = OwnProps<TFields, TRow>;

/**
 * The value one root installs for its connected parts and hooks: the
 * provider, at the widest shape the context can hold, this root's own
 * filter records and the words it speaks. The hooks narrow the provider back
 * to its collection's types after checking, at runtime, that the collection
 * is the one they were handed.
 */
export type ContextOptions = {
  /** The root's provider, at the widest shape the context can hold. */
  readonly provider: DataViewsProvider<readonly SchemaFieldDefinition[]>;
  /** Every message the root's parts render or announce, resolved over English. */
  readonly messages: DataViewsMessages;
  /** The names the root's parts give the data, over the collection's. */
  readonly names: ResolvedLabels;
  /**
   * Say an outcome that has no place on screen through the root's one
   * announcer, which belongs to this root's UI scope: a part says what its own
   * command did, so a second root over the provider says nothing of it.
   */
  readonly announce: (message: ReactNode, topic?: AnnouncerTopic) => void;
  /**
   * The filter records of this root — one per field and legal operator.
   * The root's, not the provider's: two roots on one provider share the
   * applied query and never each other's half-typed input.
   */
  readonly filters: FilterHandles<readonly SchemaFieldDefinition[]>;
  /**
   * End every input session of the root's filter records, as leaving an
   * input or submitting the filters does: the next edit of a typed value —
   * text, a number or a date — is a history step of its own, where a
   * session's later edits replace its first.
   */
  readonly endSessions: () => void;
  /** The ref the root renders its announcer's region with; no part reads it. */
  readonly announcer: RefObject<AnnouncerHandle | null>;
};

/**
 * The DataViews root and its connected parts, each a member: the type
 * `Provider.tsx` casts the root to.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsComponent = (<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  props: DataViewsProps<TFields, TRow>,
) => ReactElement) & {
  /**
   * The connected action bar, over the current selection.
   *
   * @experimental Pre-release: the whole surface is still settling, and this
   * name may change or move before the first release.
   */
  readonly ActionBar: typeof ActionBar;
  /**
   * The collection's rows, bound to this root.
   *
   * @experimental Pre-release: the whole surface is still settling, and this
   * name may change or move before the first release.
   */
  readonly DataTable: typeof ConnectedDataTable;
  /**
   * The connected query-editing part of the composition.
   *
   * @experimental Pre-release: the whole surface is still settling, and this
   * name may change or move before the first release.
   */
  readonly Filters: typeof Filters;
  /**
   * The connected window-navigation part of the composition.
   *
   * @experimental Pre-release: the whole surface is still settling, and this
   * name may change or move before the first release.
   */
  readonly Pagination: typeof Pagination;
  /**
   * The connected saved-view control, over the store the provider was given.
   *
   * @experimental Pre-release: the whole surface is still settling, and this
   * name may change or move before the first release.
   */
  readonly SavedViews: typeof SavedViews;
  /**
   * The connected search part, over the applied search.
   *
   * @experimental Pre-release: the whole surface is still settling, and this
   * name may change or move before the first release.
   */
  readonly Search: typeof Search;
  /**
   * The connected sort panel, over the applied ordering.
   *
   * @experimental Pre-release: the whole surface is still settling, and this
   * name may change or move before the first release.
   */
  readonly SortPanel: typeof SortPanel;
};

/**
 * The columns a connected part narrows its records by: a list from
 * `createColumns`, or plain columns over `RowRecord`.
 */
export type ConnectedColumns<TRow extends object, TColumn> =
  DeclaredColumns<TRow> | (RowRecord extends TRow ? readonly TColumn[] : never);
