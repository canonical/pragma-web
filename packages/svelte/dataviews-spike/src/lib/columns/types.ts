/**
 * What a column declares and what its cell's snippet is handed. The value
 * types are a copy of dataviews-react's `createColumns.ts`: they name no
 * React type, so they could live in the core.
 */
import type {
  Applicability,
  Collection,
  FieldNameOf,
  RowRecord,
  SchemaFieldDefinition,
} from "@canonical/dataviews-core";
import type { ColumnSizing } from "@canonical/dataviews-core/bindings";
import type { Snippet } from "svelte";

type Fields = readonly SchemaFieldDefinition[];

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

/** The value one field of a record carries, by name or by dot path. */
export type ValueAt<
  TRow,
  TName extends string,
  TUnion = TRow,
> = TRow extends unknown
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

/** What one cell's snippet is handed. */
export type CellProps<TValue = unknown, TRow extends object = RowRecord> = {
  readonly value: TValue;
  readonly record: TRow;
  readonly applicability: Applicability;
  readonly rowId: string;
  readonly columnId: string;
};

/** What a snippet over one field of one collection is handed. */
export type CellOf<TCollection, TName extends string> =
  TCollection extends Collection<infer _TFields, infer TRow>
    ? CellProps<ValueAt<TRow, TName>, TRow>
    : never;

/** The members every column takes, whatever it shows. */
export type ColumnOptions = {
  readonly header: string;
  readonly sizing?: ColumnSizing;
  readonly sortable?: boolean;
};

/** One rendered column, as the table reads it. */
export type DataTableColumn<TRow extends object = RowRecord> = ColumnOptions & {
  readonly id: string;
  readonly field: string;
  readonly cell?: Snippet<[CellProps<unknown, TRow>]>;
};

/** One declared column over whichever of the collection's fields it shows. */
export type TypedColumn<TFields extends Fields, TRow extends object> = {
  [TName in FieldNameOf<TFields>]: ColumnOptions & {
    readonly field: TName;
    readonly id?: string;
    readonly cell?: Snippet<[CellProps<ValueAt<TRow, TName>, TRow>]>;
  };
}[FieldNameOf<TFields>];

declare const declaredOver: unique symbol;

/** A column list `createColumns` returned, over one collection's fields. */
export type DeclaredColumns<
  TFields extends Fields = Fields,
  TRow extends object = RowRecord,
> = readonly DataTableColumn<TRow>[] & {
  readonly [declaredOver]: readonly [TFields, TRow];
};

/**
 * One snippet per field, under the field's own name. Renaming the key
 * (`kindCell`) loses the inference: TypeScript gives no contextual type
 * through a generic mapped type whose keys are remapped.
 */
export type CellSnippets<TFields extends Fields, TRow extends object> = {
  readonly [TName in FieldNameOf<TFields>]?: Snippet<
    [CellProps<ValueAt<TRow, TName>, TRow>]
  >;
};
