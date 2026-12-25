/** What the elements' properties are written with. */

import type {
  AnyDataViewsProvider,
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import type { nothing, TemplateResult } from "lit";
import type { Observed } from "./directives/index.js";

/**
 * What a cell may return: what Lit draws, less what it would print as
 * "[object Object]" or "false". An iterable covers Lit's `map`, whose items Lit
 * types as unknown, so a list of records is not refused. Any directive but
 * `observe` goes inside a template: Lit's public type for one is empty, and
 * would let a record through.
 */
export type Renderable =
  | TemplateResult
  | Observed
  | Node
  | string
  | number
  | typeof nothing
  | null
  | undefined
  | Iterable<unknown>;

/**
 * Where a part that can stand alone finds its records: a provider of its own,
 * which wins and brings the part its own words, or the enclosing root's.
 *
 * With neither, it draws nothing and says so once in the browser's console; on
 * the server it throws. There is no way to say that a provider comes later but
 * to leave a table's `columns` undefined. A template checks none of these
 * properties.
 */
export type ProvidedProps = {
  /**
   * Made by `createDataViewsProvider`, over any collection: anything else
   * throws when it draws. It wins over the enclosing root's; left undefined,
   * the root's is read. Property only.
   */
  provider?: AnyDataViewsProvider | undefined;
  /**
   * The words the part says: any of them, over the English record. Read only
   * with `provider`: given without one they are ignored, and the part says so
   * once. Hold the record at module scope: one written inline is new at every
   * drawing, and draws the part again. Property only.
   */
  messages?: Partial<DataViewsMessages> | undefined;
  /**
   * The names of the collection's data, in the reader's language: the records'
   * noun, each field's label and each option's. Read only with `provider`, as
   * `messages`. An element knows no collection, so a field it lacks is not
   * refused here: annotate the object with `DataViewsLabels`. Property only.
   */
  labels?: DataViewsLabels | undefined;
};
