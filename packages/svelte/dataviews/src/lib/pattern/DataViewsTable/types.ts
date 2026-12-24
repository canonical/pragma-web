import type {
  DisplayStatus,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Snippet } from "svelte";
import type { DeclaredColumns } from "../../columns/index.js";
import type {
  Mounted,
  NativeProps,
  Options,
  ProviderProps,
  Rendered,
} from "../../types.js";
import type { DataTableVirtualization } from "../../virtualization/index.js";

/** A settings cell is drawn only by a table whose settings have an id. */
type SettingsProps =
  | {
      /** The table's id: its settings are kept under `table.<id>.*`. */
      id?: string | undefined;
      settings?: undefined;
    }
  | {
      id: string;
      /** The settings cell, such as `<DataTableSettingsMenu />`. */
      settings: Snippet;
    };

type OwnProps<TRow extends object, TValues extends object> = {
  /** The list `createColumns` returned, itself and no copy of it. */
  columns: DeclaredColumns<TRow, TValues>;
  /** The table's accessible name. */
  label: string;
  /** Draws a leading column of checkboxes over the provider's selection. */
  selectable?: boolean | undefined;
  /**
   * Names a record's row and checkbox, over the row header's text; a blank name
   * counts as none.
   */
  getRowLabel?: ((row: NoInfer<TRow>, rowId: string) => string) | undefined;
  /** Mounts only the rows near the viewport, from `virtualizeRows`. */
  virtualization?: DataTableVirtualization | undefined;
  /** What a status says, in place of its message. */
  status?: Snippet<[DisplayStatus]> | undefined;
  /** What columns draw: the list's own `<columns.Content>` parts only. */
  children?: Snippet | undefined;
  /** The `<table>`'s own attributes; `class` and `style` merge. */
  tableProps?:
    | NativeProps<
        "table",
        | "id"
        | "role"
        | "tabindex"
        | "aria-label"
        | "aria-labelledby"
        | "aria-busy"
        | "aria-rowcount"
      >
    | undefined;
};

/**
 * Props of the table, inside a root or over a provider of its own. Every other
 * attribute goes to its outer element.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataViewsTableProps<
  TFields extends
    readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
  TValues extends object = object,
> = OwnProps<TRow, TValues> &
  ProviderProps<TFields, TRow> &
  SettingsProps &
  NativeProps<
    "div",
    | keyof OwnProps<TRow, TValues>
    | "id"
    | "role"
    | "aria-label"
    | "aria-labelledby"
  >;

/** The table, inferring its records and cells from `columns`. */
export type DataViewsTableComponent = {
  new <
    TFields extends readonly SchemaFieldDefinition[],
    TRow extends object,
    TValues extends object,
  >(
    options: Options<DataViewsTableProps<TFields, TRow, TValues>>,
  ): Mounted<DataViewsTableProps<TFields, TRow, TValues>>;
  <
    TFields extends readonly SchemaFieldDefinition[],
    TRow extends object,
    TValues extends object,
  >(
    internals: unknown,
    props: DataViewsTableProps<TFields, TRow, TValues>,
  ): Rendered;
};
