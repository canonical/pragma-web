import type { RecordTypes } from "../collection/index.js";
import { type Schema, type SchemaFieldDefinition } from "../schema/index.js";
import type { EffectiveOrdering, EmptyPlacement } from "./types.js";
/** What ordering rows needs: the ordering, the kinds, the collation and where empties go. */
type OrderRowsConfig = {
    readonly ordering: EffectiveOrdering;
    /** The field kinds. A term naming no field of it orders nothing. */
    readonly schema: Schema<readonly SchemaFieldDefinition[]>;
    /**
     * The BCP-47 tag text compares under, as the source declares it, or null
     * to compare by code unit.
     */
    readonly collation: string | null;
    /** Where each placed field's empty values order; last for every other. */
    readonly empties: Readonly<Record<string, EmptyPlacement>>;
    /** The collection's record types, or null when it has one. */
    readonly types: RecordTypes | null;
};
/**
 * Order rows by one effective ordering.
 *
 * Each term reads its field through its kind: text through the source's
 * collation, or by digit runs where the runtime has no data for it,
 * `choices` by declared option index with unknown values after the known
 * ones, dates as instants however the row spells them, presence unset
 * before set, numbers numerically. A value the kind has none of — absent,
 * null, an empty string, or outside its domain — orders after every value
 * that has one in both directions, or before every one in both directions
 * where the source places that field's empties first. A presence field has
 * no empty value, since absent is unset; only a row the field does not
 * apply to orders with the empties.
 *
 * A term naming no field of the schema orders nothing: a field with no kind
 * cannot be compared meaningfully, and pretending otherwise is how a column
 * comes to sort by code unit.
 *
 * Each row's keys are read once rather than once per comparison. The sort
 * is stable, so rows the ordering leaves equal keep their input order —
 * which is what a source declaring an unnamed tiebreak over complete local
 * input means by it.
 */
export default function orderRows<TRow extends object>(rows: readonly TRow[], config: OrderRowsConfig): readonly TRow[];
export {};
