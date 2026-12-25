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
   * Made by `createDataViewsProvider`, over any collection: an element takes no
   * type parameter. Anything else throws when it draws. Undefined until the
   * page has it: the parts wait, and leave a server's markup as it is. Property
   * only.
   */
  provider?: AnyDataViewsProvider | undefined;
  /**
   * The words every part of the root says, over the English record: any of
   * them, or all. A whole replacement annotated as `DataViewsMessages` fails to
   * compile while it misses one. The root holds the record while it is the same
   * object: one written inline is new at every drawing of the page, and draws
   * every part that reads it again. Property only.
   */
  messages?: Partial<DataViewsMessages> | undefined;
  /**
   * The names of the collection's data, in the reader's language: the records'
   * noun, each field's label and each option's, over what the collection
   * declares. An element knows no collection, so a field it lacks is not
   * refused here: annotate the object with `DataViewsLabels`. Property only.
   */
  labels?: DataViewsLabels | undefined;
};
