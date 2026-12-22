/** Every type of the public surface, and the members they are made of. */

import type {
  Applicability,
  Collection,
  DataViewsLabels,
  DataViewsMessages,
  DataViewsProvider,
  DisplayStatus,
  FieldNameOf,
  FilterHandles,
  PredicateOperand,
  PredicateOperator,
  ReadonlyChannel,
  ResetConfig,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ColumnSizing } from "@canonical/dataviews-core/bindings";
import type { nothing, TemplateResult } from "lit";

/**
 * What a cell may return. Narrower than Lit's own `unknown`, so a record is
 * refused. A directive goes inside a template: Lit's public type for its
 * result is empty, and would accept the record too.
 */
export type Renderable =
  | TemplateResult
  | Node
  | string
  | number
  | typeof nothing
  | null
  | readonly Renderable[];

/** A provider over any collection: an element cannot carry type parameters. */
// biome-ignore lint/suspicious/noExplicitAny: a provider is invariant in its fields and rows
export type AnyProvider = DataViewsProvider<any, any>;

/* ---------------------------------------------------------------- Fields */

/** What a field's own content is handed, in whichever renderer draws it. */
export type DisplayFieldCellProps<
  TValue = unknown,
  TRow extends object = RowRecord,
> = {
  /** The field's value; undefined where the field does not apply. */
  readonly value: TValue;
  readonly record: TRow;
  readonly applicability: Applicability;
  readonly rowId: string;
  readonly columnId: string;
  /**
   * Whether the row is selected. Draw it through `observe`: selecting a row
   * draws no cell again.
   */
  readonly selected: ReadonlyChannel<boolean>;
};

/** One field a renderer shows, with its heading and content of its own. */
export type DisplayField<TRow extends object = RowRecord> = {
  readonly id: string;
  /** Left out, the field's label. */
  readonly header?: string | TemplateResult;
  /** Defaults to the id. */
  readonly field?: string;
  /**
   * Draws the content, in the renderer's shadow root. Mark an element with
   * `part` to style it from the page.
   */
  readonly cell?: (props: DisplayFieldCellProps<unknown, TRow>) => Renderable;
};

/** A display field with what only a column adds. */
export type DataTableColumn<TRow extends object = RowRecord> =
  DisplayField<TRow> & {
    readonly sizing?: ColumnSizing;
    /** Defaults to true. */
    readonly hideable?: boolean;
    readonly sortable?: boolean;
    readonly resizable?: boolean;
    /** The column's cell heads its row and names it. At most one column. */
    readonly rowHeader?: boolean;
  };

declare const declaredOver: unique symbol;

/**
 * What `createColumns` returns. The brand is contravariant, as a cell is, so
 * an element that knows no record type takes any list, and nothing but one.
 */
export type DeclaredColumns<TRow extends object> =
  readonly DataTableColumn<TRow>[] & {
    readonly [declaredOver]: (row: TRow) => void;
  };

/* -------------------------------------------------------- Typed columns */

type Declaring<TUnion, TName> = TUnion extends unknown
  ? TName extends keyof TUnion
    ? TUnion
    : never
  : never;
type Missing<TUnion, TName> = [Declaring<TUnion, TName>] extends [never]
  ? unknown
  : undefined;
type Absent<TMember> = undefined extends TMember
  ? undefined
  : null extends TMember
    ? undefined
    : never;
type OwnKeys<TRow> = keyof {
  [K in keyof TRow as string extends K
    ? never
    : number extends K
      ? never
      : K]: TRow[K];
};
type Unchecked<TRow, TName> = TName extends OwnKeys<TRow> ? never : undefined;
type Through<TValue, TRest extends string> = TValue extends object
  ? ValueAt<TValue, TRest>
  : undefined;
type ValueAt<TRow, TName extends string, TUnion = TRow> = TRow extends unknown
  ? TName extends `${infer THead}.${infer TRest}`
    ? THead extends keyof TRow
      ?
          | Through<NonNullable<TRow[THead]>, TRest>
          | Absent<TRow[THead]>
          | Unchecked<TRow, THead>
      : Missing<TUnion, THead>
    : TName extends keyof TRow
      ? TRow[TName] | Unchecked<TRow, TName>
      : Missing<TUnion, TName>
  : never;
type Scoped<
  TFields extends readonly SchemaFieldDefinition[],
  TName extends string,
> = "appliesTo" extends keyof Extract<
  TFields[number],
  { readonly field: TName }
>
  ? undefined
  : never;
type ColumnMembers<TRow extends object> = Omit<
  DataTableColumn<TRow>,
  "id" | "field" | "header" | "cell"
>;
type TypedColumnOf<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TName extends string,
> = ColumnMembers<TRow> & {
  readonly field: TName;
  readonly header?: string | TemplateResult;
  /** The field's name unless two columns show it. */
  readonly id?: string;
  readonly cell?: (
    props: DisplayFieldCellProps<
      ValueAt<TRow, TName> | Scoped<TFields, TName>,
      TRow
    >,
  ) => Renderable;
};
type ExtraColumn<TRow extends object> = ColumnMembers<TRow> & {
  readonly field?: never;
  readonly id: string;
  readonly header: string | TemplateResult;
  readonly cell: (props: DisplayFieldCellProps<unknown, TRow>) => Renderable;
};

/** A column over a field of the collection, or an extra one over none. */
export type TypedColumn<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> =
  | {
      [TName in FieldNameOf<TFields>]: TypedColumnOf<TFields, TRow, TName>;
    }[FieldNameOf<TFields>]
  | ExtraColumn<TRow>;

/* ------------------------------------------------------- The root's scope */

/** What an element inside a root reads and commands, typed by its collection. */
export type DataViewsScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
> = Pick<
  DataViewsProvider<TFields, TRow>,
  "collection" | "capabilities" | "store" | "views" | "refresh" | "runAction"
> & {
  /** This root's filter handles, one per field and legal operator. */
  readonly filters: FilterHandles<TFields>;
};

/** The collection an element is typed by. */
export type AnyCollection = Collection<
  readonly SchemaFieldDefinition[],
  never
>;

/* ------------------------------------------------------ Element properties */

/** `ds-data-views`: the provider it shares, and its parts' words and names. */
export type DataViewsProps = {
  /** Undefined until the page has it; the parts wait and touch nothing. */
  provider: AnyProvider | undefined;
  messages: Partial<DataViewsMessages> | undefined;
  labels: DataViewsLabels | undefined;
};

/** What a standalone element takes and its connected twin reads from the root. */
type StandaloneProps = DataViewsProps;

/** `ds-data-views-table`: the connected table. */
export type DataViewsTableProps = {
  /**
   * From `createColumns`, over the root's collection: the element has no type
   * parameter, so it compares the two when it draws.
   */
  columns: DeclaredColumns<never>;
  /** The table's accessible name. Attribute `label`. */
  label: string;
  /** Attribute `selectable`, reflected. */
  selectable: boolean;
  /** Names a row and its checkbox. Annotate the parameter with the record. */
  getRowLabel: ((record: never, rowId: string) => string) | undefined;
  /** Replaces a status's words. */
  renderStatus: ((status: DisplayStatus) => Renderable) | undefined;
  /** From `virtualizeRows`. */
  virtualization: DataTableVirtualization | undefined;
  /**
   * What the settings cell draws: a `<ds-data-table-settings-menu>`. A
   * property and no slot, since the server must know whether to draw the cell.
   * Requires `id`.
   */
  settings: TemplateResult | undefined;
  /** The host's own id, under which the settings are kept: `table.<id>.*`. */
  id: string;
};

/** `ds-data-table`: the same table over a provider, reading no root. */
export type DataTableProps = DataViewsTableProps & StandaloneProps;

/** `ds-data-views-pagination`. */
export type DataViewsPaginationProps = {
  /** Defaults to the messages' `pagination`. */
  label: string | undefined;
  /** Defaults to 50, 75 and 100; the applied size is always offered. */
  sizes: readonly number[] | undefined;
};

/** `ds-pagination-bar`: the same bar over a provider, reading no root. */
export type PaginationBarProps = DataViewsPaginationProps & StandaloneProps;

/** `ds-data-views-search`. */
export type DataViewsSearchProps = {
  /** The visible label. Defaults to the messages' `search`. */
  label: string | undefined;
  placeholder: string | undefined;
};

/** `ds-data-views-filters`. */
export type DataViewsFiltersProps = {
  /** The group's name. Defaults to the messages' `filters`. */
  label: string | undefined;
  /** The fields shown by default; a restricted field always shows. */
  primary: readonly string[] | undefined;
};

/** `ds-data-views-sort-panel`. */
export type DataViewsSortPanelProps = { label: string | undefined };

/** `ds-data-views-saved-views`. */
export type DataViewsSavedViewsProps = { label: string | undefined };

/** `ds-data-views-action-bar`. */
export type DataViewsActionBarProps = {
  label: string | undefined;
  /** Shows no selection count. Attribute `hide-count`. */
  hideCount: boolean;
};

/** `ds-data-table-settings-menu`: the words are the root's, so it takes none. */
export type DataTableSettingsMenuProps = Readonly<Record<never, never>>;

/** `ds-data-views-reset`. The words are its default slot. */
export type DataViewsResetProps = {
  /** What returns to where it started: "query", "preferences" or a list. */
  config: ResetConfig | undefined;
};

/** `ds-data-views-query-bar`. */
export type DataViewsQueryBarProps = {
  /** Defaults to the messages' `queryBar`. */
  label: string | undefined;
  /** The fields shown beside the bar, in order. */
  quickFilters:
    | readonly (
        | string
        | {
            readonly field: string;
            /** Words beside the name, or a button opening a panel. */
            readonly arrangement: "words" | "button";
          }
      )[]
    | undefined;
  /** Named values per field, resolved when they are committed. */
  presets:
    | {
        readonly [field: string]: readonly {
          readonly label: string;
          readonly resolve: () => {
            readonly operator: PredicateOperator;
            readonly operands: readonly PredicateOperand[];
          };
        }[];
      }
    | undefined;
};

declare const virtualized: unique symbol;

/** What `virtualizeRows` returns; nothing to read. */
export type DataTableVirtualization = { readonly [virtualized]: true };
