import type { ResolvedLabels } from "@canonical/dataviews-core/bindings";
import type { ReactNode } from "react";
import type { DisplayField } from "../common/index.js";
import readFieldName from "./readFieldName.js";

/** A field with its heading. */
type Headed<TField> = TField & { readonly header: ReactNode };

/** Whether a field heads itself. */
const isHeaded = <TField extends DisplayField<never>>(
  field: TField,
): field is Headed<TField> => field.header !== undefined;

/**
 * The fields a renderer draws, each with its heading: its own `header`, or
 * its field's label. The same list where every field heads itself, so a
 * caller's headings cost no new list.
 *
 * @param fields - The renderer's fields, in their order.
 * @param names - The names the renderer gives the data.
 * @returns The fields, each headed.
 */
export default function headFields<TField extends DisplayField<never>>(
  fields: readonly TField[],
  names: ResolvedLabels,
): readonly Headed<TField>[] {
  return fields.every(isHeaded)
    ? fields
    : fields.map((field) =>
        isHeaded(field)
          ? field
          : { ...field, header: names.readFieldLabel(readFieldName(field)) },
      );
}
