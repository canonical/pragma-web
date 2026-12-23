/**
 * Hook domain types for the DataViewsTable domain. Each hook declares its props
 * and result types here.
 */

import type {
  ReadonlyChannel,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type {
  ColumnControls,
  ColumnLayoutState,
  GridInteraction,
  ProviderHost,
  RowChannels,
  SortControls,
} from "@canonical/dataviews-core/bindings";
import type { ReactNode, RefObject } from "react";
import type { MachineScope } from "../../../../../../hooks/index.js";
import type {
  AnyDataTableColumn,
  HeadedDataTableColumn,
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

/** The table's column management: the core's state, and its commands. */
export type UseColumnManagementResult<TColumn extends HeadedDataTableColumn> =
  ReturnType<ColumnControls<TColumn, ReactNode>["state"]["get"]> & {
    /** The columns as the core holds them, for what follows which are shown. */
    readonly columns: ColumnControls<TColumn, ReactNode>["state"];
    /** Apply one change to one column; one identity for every column. */
    readonly changeColumn: ColumnControls<TColumn, ReactNode>["change"];
    /** Return to the arrangement beneath the viewer's own changes. */
    readonly resetColumns: () => void;
    /** Where a change, or the reset, leads before scripts run. */
    readonly spellHref: ColumnControls<TColumn, ReactNode>["spellHref"];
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
export type UseHeaderSortResult = Pick<
  ReturnType<SortControls["state"]["get"]>,
  "linked" | "places" | "primary" | "refusal"
> &
  Pick<SortControls, "change" | "spellHref"> & {
    /** Let a refusal's reason go. */
    readonly clearRefusal: () => void;
  };

/**
 * What the tab stop hook reads: the header row, whose table is read once
 * committed, and whether the table draws links of its own before then.
 */
export type UseTabStopProps = readonly [
  headerRow: RefObject<HTMLTableRowElement | null>,
  hasLinks: boolean,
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
