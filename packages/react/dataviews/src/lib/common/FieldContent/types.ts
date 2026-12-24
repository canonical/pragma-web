import type { Applicability } from "@canonical/dataviews-core";
import type { RowChannels } from "@canonical/dataviews-core/bindings";
import type { DisplayField } from "../DisplayField/index.js";

/** Props of one field's content, in a table's cell or on a card. */
export type FieldContentProps<TRow extends object> = {
  /** The record's row channels. */
  readonly channels: RowChannels<TRow>;
  /**
   * The field's name on the record, whose channel is in `channels`; undefined
   * for content over no field, which is handed no value.
   */
  readonly field: string | undefined;
  /** The declaring field's identity: a table's column, a card's field. */
  readonly columnId: string;
  /** The field's own content; left out, the default text. */
  readonly cell: DisplayField<TRow>["cell"];
  /** Whether a field applies to a record. */
  readonly readApplicability: (field: string, row: TRow) => Applicability;
};
