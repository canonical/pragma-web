/** What the elements' properties are written with. */

import type {
  Collection,
  DataViewsLabels,
  DataViewsMessages,
  DataViewsProvider,
  SchemaFieldDefinition,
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
 * A provider over any collection, as an element holds one: an element takes no
 * type parameter. Only `identify` is left out, since it takes the record a
 * collection was declared over, and so keeps a provider of one record type from
 * standing for a provider of any.
 */
export type HeldProvider = Omit<
  DataViewsProvider<readonly SchemaFieldDefinition[], object>,
  "collection"
> & {
  readonly collection: Omit<
    Collection<readonly SchemaFieldDefinition[], object>,
    "identify"
  >;
};

/**
 * Where a part that can stand alone finds its records: a provider of its own,
 * which wins and brings the part its own words, or the enclosing root's.
 *
 * With neither, it draws nothing and says so once in the browser's console; on
 * the server it throws. A template checks none of these properties.
 */
export type ProvidedProps = {
  /**
   * Made by `createDataViewsProvider`: anything else throws when it draws.
   * Undefined reads the enclosing root: there is no way to say "later" but to
   * leave the table's `columns` undefined. Property only.
   */
  provider?: HeldProvider | undefined;
  /**
   * Any of the messages, over the English record. Read only with `provider`:
   * given without one they are ignored, and the part says so once. Property
   * only.
   */
  messages?: Partial<DataViewsMessages> | undefined;
  /**
   * The names of the collection's data, in the reader's language. Read only
   * with `provider`, as `messages`. An element knows no collection, so a field
   * it lacks is not refused here: annotate the object with `DataViewsLabels`.
   * Property only.
   */
  labels?: DataViewsLabels | undefined;
};
