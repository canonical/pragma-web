/**
 * Hook domain types for the DataViewsTable domain. Each hook declares its props
 * and result types here.
 */

import type {
  DataViewsProvider,
  ReadonlyChannel,
  RowRecord,
  SchemaFieldDefinition,
  SortDirection,
} from "@canonical/dataviews-core";
import type {
  ColumnControls,
  ColumnLayoutState,
  GridInteraction,
  ProviderHost,
  RowChannels,
} from "@canonical/dataviews-core/bindings";
import type { ReactNode, RefObject } from "react";
import type { MachineScope } from "../../../../../../hooks/index.js";
import type {
  ColumnChange,
  ColumnSetting,
  SettingsDestinations,
} from "../../../../../../subcomponent/DataTableSettingsMenu/index.js";
import type {
  AnyDataTableColumn,
  HeadedDataTableColumn,
  SortPrecedence,
} from "../common/index.js";

/**
 * What the column management hook reads: the provider with the table's words
 * and announcer, the declared columns, the header row, and the table's id,
 * under which its arrangement is kept. Without one it is kept for the mount.
 */
export type UseColumnManagementProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TColumn extends HeadedDataTableColumn,
> = readonly [
  scope: MachineScope<TFields, TRow>,
  columns: readonly TColumn[],
  headerRow: RefObject<HTMLTableRowElement | null>,
  options?: { readonly id?: string | undefined },
];

/** The table's column management, as its menus read it. */
export type UseColumnManagementResult<TColumn extends HeadedDataTableColumn> = {
  /** The columns as the core holds them, for what follows which are shown. */
  readonly columns: ColumnControls<TColumn, ReactNode>["state"];
  /** The columns shown, in order; one list while they are the same. */
  readonly shown: readonly TColumn[];
  /** Their widths, a resize's live preview, and what moves an edge. */
  readonly geometry: ReturnType<
    ColumnControls<TColumn, ReactNode>["state"]["get"]
  >["geometry"];
  /** Every declared column in the arrangement's order, with the changes it takes. */
  readonly settings: readonly ColumnSetting[];
  /** Whether a reset would change the viewer's own layer. */
  readonly resettable: boolean;
  /**
   * Why no column can change yet — the view a link opened is still being
   * listed — or null.
   */
  readonly reason: string | null;
  /**
   * The changes one shown column takes once `reason` is null, one object per
   * column while those changes hold.
   */
  readonly readOffers: (columnId: string) => ColumnSetting["offers"];
  /** Whether the reader may ever hide one column. */
  readonly isHideable: (columnId: string) => boolean;
  /** Apply one change to one column; one identity for every column. */
  readonly changeColumn: (columnId: string, change: ColumnChange) => void;
  /** Return to the arrangement beneath the viewer's own changes. */
  readonly resetColumns: () => void;
  /**
   * Where every change and the reset lead without scripting, spelled over
   * one reading of the query, or null where the navigation adapter spells none.
   */
  readonly listDestinations: () => SettingsDestinations | null;
};

/**
 * What one table's geometry is resolved from: its column layout, its grid
 * interaction, and the shown columns' ids.
 */
export type UseTableGeometryProps = readonly [
  layout: ReadonlyChannel<ColumnLayoutState>,
  interaction: GridInteraction,
  columnIds: readonly string[],
];

/** One table's resolved geometry. */
export type UseTableGeometryResult = {
  /**
   * Attaches the container whose inline size the solver resolves against,
   * returning the detach when there is an observer to disconnect. A React 19
   * ref callback that returns a cleanup is never called with `null`, so the
   * node is always a real one.
   */
  readonly attach: (node: HTMLTableElement) => (() => void) | undefined;
  /**
   * Attaches a cell one of the stylesheet's own tracks sizes — the
   * selection column's, the settings cell's — whose width the columns
   * leave; the cleanup gives it back.
   */
  readonly reserve: (cell: HTMLTableCellElement) => () => void;
  /**
   * The shared track list every row of this table consumes; undefined with
   * no columns, where there is no track to publish.
   */
  readonly template: string | undefined;
  /** The resolved widths, positionally aligned with the column ids. */
  readonly widths: readonly number[];
};

/**
 * What the header row's sort hook reads: the provider, the columns shown,
 * and the words and announcer an activation's outcome is said through.
 */
export type UseHeaderSortProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = readonly [
  scope: MachineScope<TFields, TRow>,
  columns: ReadonlyChannel<{ readonly shown: readonly AnyDataTableColumn[] }>,
];

/** What the header row's sort hook gives each header. */
export type UseHeaderSortResult = {
  /** Where each field stands in the ordering in force, by field. */
  readonly places: ReadonlyMap<string, SortPrecedence>;
  /** The one column that carries `aria-sort`, or null when none shows the first term. */
  readonly primaryColumnId: string | null;
  /** The fields the reader's own ordering names, which a column's menu can remove. */
  readonly stated: ReadonlySet<string>;
  /** Why the last activation of a column changed nothing, worded, or null. */
  readonly readReason: (columnId: string) => string | null;
  /**
   * Where a plain activation of a column leads without scripting, as
   * `?query`, or null for a column not shown.
   */
  readonly spellDestination: (columnId: string) => string | null;
  /**
   * Activate a column's sort, as a further term when `additive`. Each action
   * takes the column's id alone and reads its field from the columns shown.
   */
  readonly sortColumn: (columnId: string, additive: boolean) => void;
  /** Sort by a column in a direction, from its menu. */
  readonly placeColumn: (columnId: string, direction: SortDirection) => void;
  /** Take a column out of the reader's ordering, from its menu. */
  readonly removeFromSort: (columnId: string) => void;
  /** Let a refusal's reason go. */
  readonly clearRefusal: () => void;
};

/**
 * What the tab stop hook reads: the provider, the header row whose table is
 * read once committed, the columns shown, whether a column's header draws a
 * sort, and whether the table has settings.
 */
export type UseTabStopProps<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = readonly [
  provider: DataViewsProvider<TFields, TRow>,
  headerRow: RefObject<HTMLTableRowElement | null>,
  columns: readonly AnyDataTableColumn[],
  isSortable: (column: AnyDataTableColumn) => boolean,
  arranged: boolean,
];

/** The table's tab index: 0 where Tab reaches nothing inside, else -1. */
export type UseTabStopResult = 0 | -1;

/**
 * What `useRowName` takes: the row's channels, the field of the column
 * heading it, applicability, the caller's `getRowLabel` if any, and
 * whether the header draws its own cell.
 */
export type UseRowNameProps<TRow extends object> = readonly [
  channels: RowChannels<TRow>,
  headerField: string | null,
  readApplicability: ProviderHost<
    readonly SchemaFieldDefinition[],
    TRow
  >["readApplicability"],
  options?: {
    /** Names the record over the row header's text. */
    readonly getRowLabel?: ((row: TRow, rowId: string) => string) | undefined;
    /** Whether the header column draws its own cell. */
    readonly drawsCell?: boolean | undefined;
  },
];

/** What `useRowName` returns: the name, and whether the header's text is it. */
export type UseRowNameResult = {
  readonly name: string;
  readonly fromHeader: boolean;
};
