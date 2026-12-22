import type { Collection } from "../collection/index.js";
import type { NavigationAdapter } from "../navigation/index.js";
import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { SourceCapabilities } from "../source/index.js";
import type { InitialState } from "../store/index.js";
import type { StartingPoint } from "./types.js";
/** What a starting point is read from: the provider's configuration. */
type StartingPointConfig<TFields extends readonly SchemaFieldDefinition[], TRow extends object> = {
    readonly collection: Collection<TFields, TRow>;
    readonly capabilities: SourceCapabilities;
    readonly navigation: NavigationAdapter;
    readonly initialState: InitialState | undefined;
    /** Whether the provider keeps saved views, so a view can ever be shown. */
    readonly keepsViews: boolean;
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
 * drops them from the location. Nothing is subscribed and nothing requested.
 *
 * @note Impure by design: it reads the navigation port once, which is what
 * standing on the location's query before anything observes it takes.
 */
export default function readStartingPoint<TFields extends readonly SchemaFieldDefinition[], TRow extends object = RowRecord>(config: StartingPointConfig<TFields, TRow>): StartingPoint;
export {};
