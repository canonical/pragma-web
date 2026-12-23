import type {
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import type { HeldProvider } from "../../types.js";

/**
 * Properties of the root, each set as a property: none has an attribute.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsProps = {
  /**
   * Made by `createDataViewsProvider`: anything else throws when it draws.
   * Undefined until the page has it: the parts wait, and leave a server's
   * markup as it is.
   */
  provider?: HeldProvider | undefined;
  /** Any of the messages, over the English record. */
  messages?: Partial<DataViewsMessages> | undefined;
  /**
   * The names of the collection's data, in the reader's language. An element
   * knows no collection, so a field it lacks is not refused here: annotate the
   * object with `DataViewsLabels`.
   */
  labels?: DataViewsLabels | undefined;
};
