import type { Query, Slice } from "../query/index.js";
import type { Schema, SchemaFieldDefinition } from "../schema/index.js";
/** Configuration of one location spelling: a query and the view open beside it. */
type LocationSpellingConfig = {
    /** The schema whose field addresses the query is spelled against. */
    readonly schema: Schema<readonly SchemaFieldDefinition[]>;
    readonly query: Query;
    /** The saved view open beside the query, or null for none. */
    readonly view: string | null;
    /** The location's parameters, whose other members are kept. */
    readonly preserve: URLSearchParams;
    /**
     * The refused clauses' keys to carry from `preserve` as they are spelled,
     * and the slice the location's readable clauses were applied as; none by
     * default.
     */
    readonly carry?: {
        readonly keys: readonly string[];
        readonly applied: Slice;
    } | undefined;
};
/**
 * A query as a location spells it, with the saved view open beside it: the
 * view first, when one is open, then the location's other parameters in
 * their order, then the query canonically. The one spelling every write to
 * the location and every destination a control leads to share, so a link
 * never drops the open view a write keeps, nor keeps one a write dropped.
 *
 * Called on every publication by the controls spelling destinations, so a
 * spelling the encoder already produced whole — no view open and none
 * carried, or the view first and alone, as the location loop leaves it — is
 * returned as it is.
 */
export default function spellLocation(config: LocationSpellingConfig): URLSearchParams;
export {};
