/** Every type of the public surface, and the members they are made of. */

import type {
  Applicability,
  DataViewsLabels,
  DataViewsMessages,
  DataViewsProvider,
  DisplayStatus,
  FieldNameOf,
  FilterHandles,
  ReadonlyChannel,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { nothing, TemplateResult } from "lit";
import type { DirectiveResult } from "lit/directive.js";
import type { ColumnBase, FieldValueOf, QueryBarConfig } from "./core.js";
import type { DataViewsStore } from "./coreMissing.js";

declare const observed: unique symbol;

/** What `observe` returns: one place in a template, bound to a channel. */
export type Observed = DirectiveResult & { readonly [observed]: true };

/**
 * What a cell may return: what Lit draws, less what it would print as
 * "[object Object]" or "false". An iterable covers Lit's `map`, whose items
 * Lit types as unknown, so a list of records is not refused. Any other
 * directive goes inside a template: Lit's public type for one is empty, and
 * would let a record through.
 */
export type Renderable =
  | TemplateResult
  | Observed
  | Node
  | string
  | number
  | typeof nothing
  | null
  | undefined
  | Iterable<unknown>;

/** A provider over any collection: an element cannot carry type parameters. */
// biome-ignore lint/suspicious/noExplicitAny: a provider is invariant in its fields and rows
export type AnyProvider = DataViewsProvider<any, any>;

/* ---------------------------------------------------------------- Fields */

/** What a cell function is handed. */
export type DisplayFieldCellProps<
  TValue = unknown,
  TRow extends object = RowRecord,
> = {
  /** The field's value; undefined where the field does not apply. */
  readonly value: TValue;
  readonly record: TRow;
  readonly applicability: Applicability;
  /**
   * Whether this row is selected, in the table's own provider. A channel, not
   * a value: selecting a row draws no cell again. Draw it with `observe`.
   */
  readonly selected: ReadonlyChannel<boolean>;
  readonly rowId: string;
  readonly columnId: string;
};

/** One column, as a table draws it. */
export type DataTableColumn<TRow extends object = RowRecord> = ColumnBase & {
  /** Left out, the field's label. */
  readonly header?: string | TemplateResult;
  /**
   * Draws the cell, in the table's shadow root. Mark an element with `part`
   * to style it from the page.
   */
  readonly cell?: (props: DisplayFieldCellProps<unknown, TRow>) => Renderable;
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

type ColumnMembers<TRow extends object> = Omit<
  DataTableColumn<TRow>,
  "id" | "field" | "header" | "cell"
>;
type TypedColumnOf<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TName extends FieldNameOf<TFields>,
> = ColumnMembers<TRow> & {
  readonly field: TName;
  readonly header?: string | TemplateResult;
  /** The field's name unless two columns show it. */
  readonly id?: string;
  readonly cell?: (
    props: DisplayFieldCellProps<FieldValueOf<TFields, TRow, TName>, TRow>,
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
  "collection" | "capabilities" | "views" | "refresh" | "runAction"
> & {
  readonly store: DataViewsStore<TRow>;
  /** This root's filter handles, one per field and legal operator. */
  readonly filters: FilterHandles<TFields>;
};

/* ------------------------------------------------------ Element properties */

/** `ds-data-views`: the provider it shares, and its parts' words and names. */
export type DataViewsProps = {
  /** Undefined until the page has it; the parts wait and touch nothing. */
  provider?: AnyProvider | undefined;
  messages?: Partial<DataViewsMessages> | undefined;
  labels?: DataViewsLabels | undefined;
};

/**
 * Where a part finds its provider when it can stand alone. Given, `provider`
 * wins over the root's, and brings the part its own words and live region.
 * Undefined reads the root around it; there is no way to say "later" but to
 * leave `columns` out. With neither provider nor root, see DVB5's question.
 */
type ProvidedProps = {
  provider?: AnyProvider | undefined;
  /** Read only with `provider`: inside a root, the words are the root's. Given
   * without one, they are ignored and the part says so once. */
  messages?: Partial<DataViewsMessages> | undefined;
  /** Read only with `provider`, as `messages`. */
  labels?: DataViewsLabels | undefined;
};

/** `ds-data-views-table`: the table, inside a root or over a provider. */
export type DataViewsTableProps = ProvidedProps & {
  /**
   * From `createColumns`, over the provider's collection: the element has no
   * type parameter, so it compares the two when it draws. Undefined until the
   * page has them: the table draws nothing and leaves the server's markup.
   */
  columns: DeclaredColumns<never> | undefined;
  /** The table's accessible name. Attribute `label`. */
  label: string;
  /** Attribute `selectable`, reflected. */
  selectable?: boolean;
  /**
   * Names a row and its checkbox. Annotate the parameter with the record: an
   * element knows no record type, so a wrong one is not refused.
   */
  getRowLabel?: ((record: never, rowId: string) => string) | undefined;
  /** Replaces a status's words. */
  renderStatus?: ((status: DisplayStatus) => Renderable) | undefined;
  /** What `virtualizeRows` returns. */
  virtualization?: DataTableVirtualization | undefined;
  /**
   * Draws the settings cell and `<ds-data-table-settings-menu>` in it. The page
   * imports the menu's entry, or the cell stays empty. Attribute `settings`,
   * reflected. Requires the host's own `id`, which the table reads from its
   * attribute and keeps the settings under, as `table.<id>.*`; without one it
   * throws.
   */
  settings?: boolean;
};

/** `ds-data-views-pagination`: beside the table, in a root or over a provider. */
export type DataViewsPaginationProps = ProvidedProps & {
  /** Defaults to the messages' `pagination`. */
  label?: string | undefined;
  /** Defaults to 50, 75 and 100; the applied size is always offered. */
  sizes?: readonly number[] | undefined;
};

/** `ds-data-views-search`. */
export type DataViewsSearchProps = {
  /** The visible label. Defaults to the messages' `search`. */
  label?: string | undefined;
  placeholder?: string | undefined;
  /** The input's own `autocomplete`. */
  autocomplete?: string | undefined;
  /** A hint tied to the input: the page's own ids do not reach it. */
  description?: string | undefined;
};

/** `ds-data-views-filters`. */
export type DataViewsFiltersProps = {
  /** The group's name. Defaults to the messages' `filters`. */
  label?: string | undefined;
  /** The fields shown by default; a restricted field always shows. */
  primary?: readonly string[] | undefined;
};

/** `ds-data-views-sort-panel`. */
export type DataViewsSortPanelProps = { label?: string | undefined };

/** `ds-data-views-saved-views`. */
export type DataViewsSavedViewsProps = { label?: string | undefined };

/** `ds-data-views-action-bar`. */
export type DataViewsActionBarProps = {
  label?: string | undefined;
  /** Shows no selection count. Attribute `hide-count`. */
  hideCount?: boolean;
};

/** `ds-data-table-settings-menu`: the words are the root's, so it takes none. */
export type DataTableSettingsMenuProps = Readonly<Record<never, never>>;

/** `ds-data-views-query-bar`. */
export type DataViewsQueryBarProps = {
  /** Defaults to the messages' `queryBar`. */
  label?: string | undefined;
  /** The fields shown beside the bar, in order. */
  quickFilters?:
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
  presets?: QueryBarConfig["presets"];
};

declare const virtualized: unique symbol;

/** What `virtualizeRows` returns; nothing to read. */
export type DataTableVirtualization = { readonly [virtualized]: true };
