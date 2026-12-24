import {
  type RowChannels,
  spellFieldValue,
} from "@canonical/dataviews-core/bindings";
import { type ReactNode, useContext } from "react";
import { useDataViewsValue } from "../../hooks/index.js";
import { areRecordsEqual } from "../../utils/index.js";
import { DataLabelsContext } from "../contexts/index.js";
import { NotApplicable } from "../NotApplicable/index.js";
import type { FieldContentProps } from "./types.js";

/** The default text reads no record: one identity, so it never redraws. */
const ignoreRecord = (): null => null;

/** A field's own content reads the whole record. */
const keepRecord = <TRow extends object>(record: TRow): TRow | null => record;

/** The default text's null, or two records holding the same fields. */
const isSameRecord = (a: object | null, b: object | null): boolean =>
  a === null || b === null ? a === b : areRecordsEqual(a, b);

/** What content over no field reads its value from: nothing, ever. */
const NO_VALUE: RowChannels<object>["fields"][string] = {
  get: () => undefined,
  subscribe: () => () => {},
};

/**
 * One field's content in a table's cell or on a card: its text, a dash where
 * the field does not apply, or the field's own cell. Content over no field,
 * which a table's extra column is, is handed the record and no value.
 *
 * @implements ds:apps.subcomponent.data_views-field_content
 */
export default function FieldContent<TRow extends object>({
  channels,
  field,
  columnId,
  cell: Content,
  readApplicability,
}: FieldContentProps<TRow>): ReactNode {
  const channel = field === undefined ? NO_VALUE : channels.fields[field];
  if (channel === undefined) {
    // The scopes observe every field shown, so content without its channel
    // is drawn against another field list.
    throw new Error(`no channel observes the field "${field}"`);
  }
  const value = useDataViewsValue(channel);
  const names = useContext(DataLabelsContext);
  const applicability = useDataViewsValue(channels.record, {
    select: (record) =>
      field === undefined ? "applies" : readApplicability(field, record),
  });
  const record = useDataViewsValue(channels.record, {
    select: Content === undefined ? ignoreRecord : keepRecord<TRow>,
    isEqual: isSameRecord,
  });
  const applies = applicability === "applies";
  if (Content === undefined || record === null) {
    if (!applies) {
      return <NotApplicable />;
    }
    // Over no field there is no value to spell.
    return field === undefined ? null : spellFieldValue(field, value, names);
  }
  return (
    <Content
      // A value the source wrote where the field does not apply is not shown.
      value={applies ? value : undefined}
      record={record}
      applicability={applicability}
      rowId={channels.id}
      columnId={columnId}
    />
  );
}
