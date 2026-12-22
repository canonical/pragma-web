/**
 * Core types this surface names and pragma-web#1800 does not have. Their home
 * is `types/core.ts` of the exhibit, whose names these follow; the loaded
 * source comes from the core's prototype, in `core-proposal/`.
 */
import type {
  AnswerState,
  DataViewsStore,
  FieldNameOf,
  ReadonlyChannel,
  ResetConfig,
  RowRecord,
  SchemaFieldDefinition,
  SelectionState,
  VisitGroup,
} from "@canonical/dataviews-core";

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

/** The value at a name of a record; a name holding a dot is a path. */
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

/** `undefined` where the field's definition scopes it to some record types. */
type Scoped<
  TFields extends readonly SchemaFieldDefinition[],
  TName extends string,
> = "appliesTo" extends keyof Extract<
  TFields[number],
  { readonly field: TName }
>
  ? undefined
  : never;

/** The type of a field's value in a collection's record: what a cell gets. */
export type FieldValueOf<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
  TName extends FieldNameOf<TFields>,
> = ValueAt<TRow, TName> | Scoped<TFields, TName>;

/** What the reader selected, and the commands that change it. */
type SelectionGroup = VisitGroup["selection"] & {
  readonly state: ReadonlyChannel<SelectionState>;
};

/** What the source answered. */
type ResultGroup<TRow extends object> = {
  readonly state: ReadonlyChannel<
    Omit<AnswerState<TRow>, "result"> & {
      readonly outcome: AnswerState<TRow>["result"];
    }
  >;
};

/** The store after the clean-up (DVB14). */
export type CleanStore<TRow extends object = RowRecord> = Omit<
  DataViewsStore<TRow>,
  "visit" | "answer"
> & {
  readonly selection: SelectionGroup;
  readonly result: ResultGroup<TRow>;
  /** Null without `spellHref`. */
  readonly spellResetHref: (config?: ResetConfig) => string | null;
};
