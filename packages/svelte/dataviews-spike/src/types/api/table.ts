/** The table and the parts that live in it. */
import type {
  DisplayStatus,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { Snippet } from "svelte";
import type { DeclaredColumns } from "./columns.js";
import type { Mounted, NativeProps, Options, Part } from "./component.js";
import type { ProviderProps } from "./root.js";
import type { DataTableVirtualization } from "./virtualization.js";

/** A settings cell is drawn only for a table whose settings have an id. */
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
  /** A list `createColumns` returned, in declared order. */
  columns: DeclaredColumns<TRow, TValues>;
  /** The table's accessible name. */
  label: string;
  /** Draws a leading column of checkboxes over the provider's selection. */
  selectable?: boolean | undefined;
  /** Names a record's row and checkbox, over the row header's text. */
  getRowLabel?: ((row: TRow, rowId: string) => string) | undefined;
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

/** The table's props; every other attribute goes to its root element. */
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

/**
 * @throws With neither a provider nor a root; over columns declared for
 * another collection than its provider's; or drawing a column that shows no
 * field and has no content with a cell.
 */
export type DataViewsTableComponent = new <
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TValues extends object,
>(
  options: Options<DataViewsTableProps<TFields, TRow, TValues>>,
) => Mounted<DataViewsTableProps<TFields, TRow, TValues>>;

/** The settings menu's props: its trigger's own attributes. */
export type DataTableSettingsMenuProps = NativeProps<
  "button",
  "type" | "disabled" | "aria-label" | "aria-labelledby"
>;

/** @throws Outside a table's settings cell. */
export type DataTableSettingsMenuComponent = Part<DataTableSettingsMenuProps>;
