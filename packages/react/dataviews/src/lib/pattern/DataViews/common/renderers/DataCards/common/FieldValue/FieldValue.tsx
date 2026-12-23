import { memo, type ReactElement } from "react";
import { FieldContent } from "../../../../../../../common/index.js";
import { readFieldName } from "../../../../../../../utils/index.js";
import type { FieldValueProps } from "./types.js";

/**
 * One field's value on a card. A field's own `cell` is handed what a table's
 * cell hands it, so it renders unchanged on a card. Without one, primitive values
 * render as text, every other value renders nothing, and a field that does
 * not apply to the record draws a dash.
 *
 * Its default text subscribes to its own field's channel, so a record
 * update re-renders only the values that changed. Memoised, so a card
 * re-rendering for its selection re-renders none of them.
 *
 * @implements ds:apps.subcomponent.data_cards-field_value
 */
const FieldValue = <TRow extends object>({
  channels,
  field,
  readApplicability,
}: FieldValueProps<TRow>): ReactElement => (
  <FieldContent
    channels={channels}
    field={readFieldName(field)}
    columnId={field.id}
    cell={field.cell}
    readApplicability={readApplicability}
  />
);

export default memo(FieldValue) as typeof FieldValue;
