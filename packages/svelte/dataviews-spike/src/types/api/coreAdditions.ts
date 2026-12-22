/**
 * What the binding needs of the core and pragma-web#1800 does not have: the
 * contract asked of DVB2. Types only; 05.svelte-api.md says how each rule is
 * proved.
 */
import type {
  AnswerGroup,
  DataViewsStore,
  Query,
  ReadonlyChannel,
  ResetConfig,
  RowRecord,
  SchemaFieldDefinition,
  SelectionState,
  Source,
  SourceCapabilities,
  SourceDelivery,
  SourcePage,
  SourceRequest,
  ViewPresentation,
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

/**
 * The value one field of a record carries, by name or dot path. Word for word
 * React's `createColumns.ts`; it names no framework, so it moves to the core.
 */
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

/** `undefined` where the field's definition scopes it to some record types. */
export type Scoped<
  TFields extends readonly SchemaFieldDefinition[],
  TName extends string,
> = "appliesTo" extends keyof Extract<
  TFields[number],
  { readonly field: TName }
>
  ? undefined
  : never;

/**
 * `readDelivery` on `createQuerySource`, from the port it already takes.
 *
 * 1. It mints an observer with the request's key, reads `getCurrentResult()`
 *    and destroys it. It never subscribes, so no fetch starts.
 * 2. A held page answers `succeeded`, a held error answers as `execute` would,
 *    anything else answers null. A page withdrawn as forbidden answers null.
 * 3. The next `execute` for the request delivers the same page, by reference,
 *    within the call: observing publishes no change and fetches nothing while
 *    the client holds the page fresh.
 */
export type ReadDelivery<TRow extends object> = (
  request: SourceRequest,
) => SourceDelivery<TRow> | null;

/**
 * The store after React's clean-up (DVB14): `visit` is `selection`, `answer`
 * is `result`, and a reset's address is the store's own to spell.
 *
 * `selection` is flat here, its commands beside its state, since
 * `store.selection.selection.toggle` would say it twice.
 */
export type CleanStore<TRow extends object = RowRecord> = Omit<
  DataViewsStore<TRow>,
  "visit" | "answer"
> & {
  readonly selection: VisitGroup["selection"] & {
    readonly state: ReadonlyChannel<SelectionState>;
  };
  readonly result: AnswerGroup<TRow>;
  /** Null without `spellHref`. */
  readonly spellResetHref: (config?: ResetConfig) => string | null;
};

/** One page somebody else loaded, with the query it answers. */
export type LoadedPage<TRow extends object = RowRecord> = {
  readonly query: Query;
  readonly page: SourcePage<TRow>;
};

export type LoadedSource<TRow extends object = RowRecord> = Source<TRow> & {
  /** Take the next loaded page; a request waiting for its query is answered. */
  readonly accept: (loaded: LoadedPage<TRow>) => void;
};

/**
 * A source that fetches nothing, for a page some loader hands over. It names
 * no framework. `src/trial/createLoadedSource.ts` is a working one.
 */
export type CreateLoadedSource = <TRow extends object = RowRecord>(config: {
  readonly capabilities: SourceCapabilities;
  readonly loaded: LoadedPage<TRow>;
  /** Load the page shown again: what `provider.refresh()` asks for. */
  readonly reload?: () => void;
}) => LoadedSource<TRow>;

/**
 * Preferences known before the first draw, beside `initialState.query`: what
 * the server read of the viewer, from a cookie or an account. Both sides start
 * from it, so nothing moves; the persistor's own read then takes over.
 */
export type InitialPreferences = {
  readonly preferences?: ViewPresentation | undefined;
};
