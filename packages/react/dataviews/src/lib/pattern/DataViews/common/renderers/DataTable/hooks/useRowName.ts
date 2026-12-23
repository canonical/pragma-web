import {
  readRowName,
  spellFieldValue,
} from "@canonical/dataviews-core/bindings";
import { useContext } from "react";
import { DataLabelsContext } from "../../../../../../common/index.js";
import { useDataViewsValue } from "../../../../../../hooks/index.js";
import type { UseRowNameProps, UseRowNameResult } from "./types.js";

/**
 * A row's name, as the core reads it from `getRowLabel`, the row header's
 * text where it applies, and the record's identity, followed as each moves.
 *
 * @param channels - The row's channels.
 * @param headerField - The field of the column heading the row, or null.
 * @param readApplicability - Whether a field applies to a record.
 * @param options - The caller's `getRowLabel`, and whether the header
 *   draws its own cell.
 * @returns The name, and whether the header's text is it.
 */
export default function useRowName<TRow extends object>(
  ...[
    channels,
    headerField,
    readApplicability,
    { getRowLabel, drawsCell = false } = {},
  ]: UseRowNameProps<TRow>
): UseRowNameResult {
  const names = useContext(DataLabelsContext);
  const headerChannel =
    headerField === null ? null : channels.fields[headerField];
  if (headerChannel === undefined) {
    // The scopes observe every field the columns show, the header's too.
    throw new Error(`no channel observes the field "${headerField}"`);
  }
  const labelled = useDataViewsValue(channels.record, {
    select: (record) =>
      getRowLabel === undefined ? null : getRowLabel(record, channels.id),
  });
  const applies = useDataViewsValue(channels.record, {
    select: (record) =>
      headerField !== null &&
      readApplicability(headerField, record) === "applies",
  });
  // The header's own channel, so the name follows its text on screen. With
  // no header nothing is read, so a replaced record leaves the row as it is.
  const headerValue = useDataViewsValue(headerChannel ?? channels.record, {
    select: (value: unknown) => (headerChannel === null ? null : value),
  });
  return readRowName({
    id: channels.id,
    label: labelled,
    header:
      headerField === null || !applies
        ? null
        : spellFieldValue(headerField, headerValue, names),
    drawsHeader: drawsCell,
  });
}
