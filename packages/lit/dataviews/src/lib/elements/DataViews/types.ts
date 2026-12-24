import type {
  AnyDataViewsProvider,
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";

/**
 * Properties of the root, each set as a property: none has an attribute.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsProps = {
  /**
   * Made by `createDataViewsProvider`, over any collection: an element takes
   * no type parameter. Anything else throws when it draws. Undefined until the
   * page has it: the parts wait, and leave a server's markup as it is.
   */
  provider?: AnyDataViewsProvider | undefined;
  /** Any of the messages, over the English record. */
  messages?: Partial<DataViewsMessages> | undefined;
  /**
   * The names of the collection's data, in the reader's language. An element
   * knows no collection, so a field it lacks is not refused here: annotate the
   * object with `DataViewsLabels`.
   */
  labels?: DataViewsLabels | undefined;
};
