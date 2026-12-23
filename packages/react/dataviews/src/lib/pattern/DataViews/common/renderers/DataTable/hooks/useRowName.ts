import { useContext } from "react";
import { DataLabelsContext } from "../../../../../../common/index.js";
import { useDataViewsValue } from "../../../../../../hooks/index.js";
import { spellFieldValue } from "../../../../../../utils/index.js";
import type { UseRowNameProps, UseRowNameResult } from "./types.js";

/** A text as a name, or null where there is none or it is blank. */
const readName = (text: string | null): string | null =>
  text === null || text.trim() === "" ? null : text;

/**
 * A row's name, worked out once: `getRowLabel`'s text where given and not
 * blank, else the row header's text where it applies and is not blank, else
 * the record's identity. Says whether the header's text is the name, so the
 * row can point at the header rather than repeat it: never where the header
 * draws its own cell, whose content is not that text.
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
  // Blank is no name at all, given or read from the header.
  const labelled = useDataViewsValue(channels.record, {
    select: (record) =>
      getRowLabel === undefined
        ? null
        : readName(getRowLabel(record, channels.id)),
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
  if (labelled !== null) {
    return { name: labelled, fromHeader: false };
  }
  const spelled =
    headerField === null || !applies
      ? null
      : readName(spellFieldValue(headerField, headerValue, names));
  return spelled !== null
    ? { name: spelled, fromHeader: !drawsCell }
    : { name: channels.id, fromHeader: false };
}
