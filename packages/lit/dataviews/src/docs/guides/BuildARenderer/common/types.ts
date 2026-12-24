import type {
  AnyDataViewsProvider,
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";

/** Properties of the first step's list. */
export type PlainListProps = {
  /**
   * The provider owning the collection's query, rows and selection. Undefined
   * until the page has it: the list waits. Property only.
   */
  provider: AnyDataViewsProvider | undefined;
  /** The list's accessible name. Attribute `label`. */
  label: string;
  /**
   * The text one record is listed as, and its checkbox named by. An element
   * knows no record type, so annotate the parameter. Property only.
   */
  nameRecord: ((record: never) => string) | undefined;
};

/** Properties of the second step's list: the first's, and its words. */
export type StatusListProps = PlainListProps & {
  /** The words the list says, over English. Property only. */
  messages: Partial<DataViewsMessages> | undefined;
  /**
   * The names of the collection's data, over the collection's own. Property
   * only.
   */
  labels: DataViewsLabels | undefined;
};

/** The field a list offers to sort by, and the name of its sort controls. */
export type RecordListSort = {
  readonly field: string;
  readonly label: string;
};

/** Properties of the standalone list: the second step's, and its controls. */
export type RecordListProps = StatusListProps & {
  /**
   * Draw a checkbox on each record, backed by the collection's selection.
   * Attribute `selectable`.
   */
  selectable: boolean;
  /**
   * Offer to sort by one field. Undefined, or naming a field the source cannot
   * sort by, the list offers no sort. Property only.
   */
  sortBy: RecordListSort | undefined;
};

/** What the standalone list and its connected twin share: all but `provider`. */
export type ScopedRecordListProps = Omit<RecordListProps, "provider">;

/**
 * What the list reads and commands: the members a provider and the scope of
 * `DataViewsController` both carry. A provider is one; so is the scope.
 */
export type RecordListScope = Pick<
  AnyDataViewsProvider,
  "collection" | "store" | "capabilities"
>;
