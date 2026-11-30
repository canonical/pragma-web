/**
 * The facts the table's common parts share, which the table derives once for
 * every part that changes a column: the changes a column takes, and each
 * declared column as the arrangement in force places it.
 */

import type { RowRecord } from "@canonical/dataviews-core";
import type { ColumnSizing } from "@canonical/dataviews-core/bindings";
import type { ReactNode } from "react";
import type { DisplayField } from "../../../../../../common/index.js";
import type { ColumnChange } from "../../../../../../subcomponent/DataTableSettingsMenu/index.js";

/**
 * One rendered column: a display field, with what only a column adds — its
 * sizing, whether it resizes, sorts from its header and may be hidden.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataTableColumn<TRow extends object = RowRecord> =
  DisplayField<TRow> & {
    /** Declared sizing; defaults to flexible with a 96px minimum. */
    readonly sizing?: ColumnSizing;
    /** Whether the viewer may hide the column; defaults to true. */
    readonly hideable?: boolean;
    /**
     * Offers sorting from the header where the source can sort the field;
     * elsewhere the heading is plain.
     */
    readonly sortable?: boolean;
    /**
     * Offers resizing from the trailing edge, within its sizing bounds; never on
     * the last column.
     */
    readonly resizable?: boolean;
    /**
     * Heads each row: the column's cell renders as the row's header and
     * names the row. At most one column; never hidden.
     */
    readonly rowHeader?: boolean;
  };

/**
 * A column over any record type: what the parts that never draw a cell
 * take, since a column's cell accepts its own record type and no wider.
 */
export type AnyDataTableColumn = DataTableColumn<never>;

/** A column with its heading: its own `header`, or its field's label. */
export type HeadedDataTableColumn = AnyDataTableColumn & {
  readonly header: ReactNode;
};

/** A change a column's own header menu offers: it is shown, so not Show. */
export type HeaderColumnChange = Exclude<ColumnChange, "show">;

/** Which changes a column's own header menu offers now. */
export type HeaderColumnOffers = Readonly<Record<HeaderColumnChange, boolean>>;
