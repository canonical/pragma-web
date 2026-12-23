import type { Collection } from "../collection/index.js";
import type { NavigationAdapter } from "../navigation/index.js";
import type { ViewPresentation } from "../presentation/index.js";
import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { SourceCapabilities } from "../source/index.js";
import type { InitialState } from "../store/index.js";
import { decodeQuery, isNarrowingIssue, readOpenView } from "../wire/index.js";
import isCarryingQuery from "./isCarryingQuery.js";
import readLocatedArrangement from "./readLocatedArrangement.js";
import type { StartingPoint } from "./types.js";

/** What a starting point is read from: the provider's configuration. */
type StartingPointConfig<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
> = {
  readonly collection: Collection<TFields, TRow>;
  readonly capabilities: SourceCapabilities;
  readonly navigation: NavigationAdapter;
  readonly initialState: InitialState | undefined;
  /** Whether the provider keeps saved views, so a view can ever be shown. */
  readonly keepsViews: boolean;
};

/** Whether a value that crossed a JSON boundary is a keyed record. */
const isRecord = (value: unknown): value is ViewPresentation =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * An initial state as it crosses a JSON boundary, checked: its query the text
 * when it is text, the empty query when it is anything else, and none at all
 * when the value is not an object; its preferences the record when they are
 * one, empty otherwise. Nothing else it carries is read.
 */
const parseInitialState = (
  value: unknown,
): {
  readonly query: string | null;
  readonly preferences: ViewPresentation;
} => {
  if (!isRecord(value)) {
    return { query: null, preferences: {} };
  }
  const { query, preferences } = value;
  return {
    query: typeof query === "string" ? query : "",
    preferences: isRecord(preferences) ? preferences : {},
  };
};

/**
 * Read where a provider starts, before anything observes it. The initial
 * state's query is decoded as a location's is, what it refuses left out and
 * reported. The location is read once: when it carries a query, that query
 * is where the provider stands, with what it refused. The open view is read
 * from the same parameters the query came from — the location's, or the
 * initial state's. A column order or hidden columns the location carries — a
 * link followed where no script keeps the arrangement — are the linked
 * arrangement, with the view the provider stands on: drawn over every layer,
 * so a server render and its hydration draw the columns the link named, and
 * the viewer's own change to that view once observed, when the location sync
 * drops them from the location. The initial state's preferences are the
 * viewer's own beneath it, until the persistor is read. Nothing is subscribed
 * and nothing requested.
 *
 * @note Impure by design: it reads the navigation port once, which is what
 * standing on the location's query before anything observes it takes.
 */
export default function readStartingPoint<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object = RowRecord,
>(config: StartingPointConfig<TFields, TRow>): StartingPoint {
  const { collection, capabilities, navigation, initialState, keepsViews } =
    config;
  const { schema } = collection;
  /** A set of parameters as the provider reads it: decoded, with its open view. */
  const readParams = (params: URLSearchParams | null) =>
    params === null
      ? null
      : {
          decoded: decodeQuery({ schema, params, capabilities }),
          view: readOpenView(params),
        };
  const { query, preferences } = parseInitialState(initialState);
  const initialParams = query === null ? null : new URLSearchParams(query);
  const fromInitial = readParams(initialParams);
  const params = navigation.read();
  const fromLocation = readParams(
    isCarryingQuery({ params, schema, keepsViews }) ? params : null,
  );
  // What the provider stands on: the location when it carries a query, the
  // initial state otherwise.
  const standing = fromLocation ?? fromInitial;
  const view = standing?.view ?? null;
  const located = readLocatedArrangement(params);
  return {
    start:
      fromInitial === null
        ? undefined
        : {
            slice: fromInitial.decoded.slice,
            window: fromInitial.decoded.window,
          },
    hasInitialQuery:
      initialParams !== null &&
      isCarryingQuery({ params: initialParams, schema, keepsViews }),
    initial:
      fromLocation === null
        ? undefined
        : {
            slice: fromLocation.decoded.slice,
            window: fromLocation.decoded.window,
          },
    issues: standing?.decoded.issues ?? [],
    withheld: fromLocation?.decoded.issues.filter(isNarrowingIssue) ?? [],
    // A provider keeping no views can show none, so it stands on none.
    view: keepsViews ? view : null,
    startView: keepsViews ? (fromInitial?.view ?? null) : null,
    linked:
      located === null
        ? undefined
        : { view: keepsViews ? view : null, presentation: located },
    preferences,
  };
}
