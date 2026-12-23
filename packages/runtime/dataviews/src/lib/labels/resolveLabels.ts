import type { Collection } from "../collection/index.js";
import type { PredicateOperand } from "../query/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { DataViewsLabels, ResolvedLabels } from "./types.js";

/** A record's own entry at a key, never one it inherits. */
const readOwn = <TValue>(
  record: { readonly [key: string]: TValue } | undefined,
  key: string,
): TValue | undefined =>
  record !== undefined && Object.hasOwn(record, key) ? record[key] : undefined;

/** A label as given, or undefined where it is blank and names nothing. */
const dropBlank = (label: string | undefined): string | undefined =>
  label?.trim() === "" ? undefined : label;

/**
 * The names a root's parts use: the root's labels, then what the
 * collection declares, then each field's name and each option's value. A
 * label given as `undefined`, or blank, is left out, so a lookup that
 * missed keeps the collection's name and no control is left without one. Frozen, so no part can rename another's data.
 *
 * @param collection - The collection whose data is named.
 * @param labels - The root's labels, in the reader's language.
 * @returns The noun and the two readers every part names data by.
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function resolveLabels<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  collection: Collection<TFields, TRow>,
  labels: DataViewsLabels<TFields> = {},
): ResolvedLabels {
  const fields: { readonly [name: string]: string | undefined } =
    labels.fields ?? {};
  const options: {
    readonly [name: string]:
      | { readonly [value: string]: string | undefined }
      | undefined;
  } = labels.options ?? {};
  const { schema } = collection;
  return Object.freeze({
    noun: labels.noun ?? collection.noun,
    readFieldLabel: (field: string): string =>
      dropBlank(readOwn(fields, field)) ??
      dropBlank(schema.findField(field)?.label) ??
      field,
    readOptionLabel: (field: string, value: PredicateOperand): string => {
      const spelled = String(value);
      const definition = schema.findField(field);
      // Only a choices field has options to name.
      if (definition?.kind !== "choices") {
        return spelled;
      }
      return (
        dropBlank(readOwn(readOwn(options, field), spelled)) ??
        dropBlank(readOwn(definition.optionLabels, spelled)) ??
        spelled
      );
    },
  });
}
