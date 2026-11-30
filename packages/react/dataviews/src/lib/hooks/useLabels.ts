import type {
  DataViewsLabels,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import { resolveLabels } from "@canonical/dataviews-core/bindings";
import { useMemo } from "react";
import { areRecordsEqual } from "../utils/index.js";
import type { UseLabelsProps, UseLabelsResult } from "./types.js";
import useStableValue from "./useStableValue.js";

/** Whether two records, either perhaps left out, name the same. */
const areGivenEqual = (
  a: object | undefined,
  b: object | undefined,
): boolean =>
  a === undefined || b === undefined ? a === b : areRecordsEqual(a, b);

/** Whether two sets of option labels name every option the same. */
const areOptionsEqual = (
  a: DataViewsLabels["options"],
  b: DataViewsLabels["options"],
): boolean =>
  areGivenEqual(a, b) ||
  (a !== undefined &&
    b !== undefined &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((field) => areGivenEqual(a[field], b[field])));

/** Whether two sets of labels name the data the same, member by member. */
const areLabelsEqual = (a: DataViewsLabels, b: DataViewsLabels): boolean =>
  areGivenEqual(a.noun, b.noun) &&
  areGivenEqual(a.fields, b.fields) &&
  areOptionsEqual(a.options, b.options);

/**
 * The names a part gives its collection's data: the application's labels
 * over what the collection declares, held at one identity while they name
 * the same. Labels written inline rebuild the object on every render; while
 * their members are the same strings, nothing that reads them renders
 * again.
 *
 * @param collection - The collection whose data is named.
 * @param options - The application's labels, in the reader's language.
 * @returns The noun and the readers every part names data by.
 */
export default function useLabels<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(
  ...[collection, { labels = {} } = {}]: UseLabelsProps<TFields, TRow>
): UseLabelsResult {
  // A part given no labels holds one empty record: every empty one is equal.
  const given = useStableValue<DataViewsLabels<TFields>>(
    labels,
    areLabelsEqual,
  );
  return useMemo(() => resolveLabels(collection, given), [collection, given]);
}
