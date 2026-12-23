import type { Applicability } from "@canonical/dataviews-core";
import type { RowChannels } from "@canonical/dataviews-core/bindings";
import type { DisplayField } from "../../../../../../../common/index.js";

/** Props of one field's value on a card. */
export type FieldValueProps<TRow extends object> = {
  /** The card's row channels, from the cards' row scopes. */
  readonly channels: RowChannels<TRow>;
  /** The field shown. */
  readonly field: DisplayField<TRow>;
  /** Whether a field applies to a record. */
  readonly readApplicability: (field: string, row: TRow) => Applicability;
};
