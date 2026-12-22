/**
 * The filter records a mounted root owns: the feedback a control shows,
 * the state one record holds, the handle it hands out and the keyed set of
 * them a root builds over its provider. Together because a control reads
 * them together, beside one input.
 */
import type { ReadonlyChannel } from "../observable/index.js";
import type { ProviderHost } from "../provider/index.js";
import type { Predicate, PredicateOperand, PredicateOperator } from "../query/index.js";
import type { SourceRefusal } from "../result/index.js";
import type { RowRecord } from "../rows/index.js";
import type { AppliedOf, EmptyOr, FieldKind, FieldKindOperators, Schema, SchemaFieldDefinition } from "../schema/index.js";
/**
 * Feedback a filter control renders beside its input. `invalid` is an
 * input the field's kind cannot read; `refused` is one it read but the
 * source cannot execute, with the coded refusals a control switches on.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FilterFeedback = {
    readonly status: "none";
} | {
    readonly status: "applied";
} | {
    readonly status: "incomplete";
} | {
    readonly status: "invalid";
    readonly reason: string;
    /** True when a prior applied predicate is still restricting results. */
    readonly retainsPredicate: boolean;
} | {
    readonly status: "refused";
    readonly refusals: readonly SourceRefusal[];
    /** True when a prior applied predicate is still restricting results. */
    readonly retainsPredicate: boolean;
};
/**
 * Immutable state of one filter record: the text in its input and the
 * feedback beside it. The applied value is its own channel.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FilterInputState = {
    readonly input: string;
    readonly feedback: FilterFeedback;
};
/**
 * One filter address on a root: observation plus bounded edits. Edits go
 * straight to the provider's applied query; an invalid, incomplete or
 * refused edit keeps the predicate already in force and says so in the
 * feedback.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FilterHandle<TApplied> = {
    /** The record's state: its input and its feedback. */
    readonly state: ReadonlyChannel<FilterInputState>;
    /** The applied semantic value, or empty while no predicate stands. */
    readonly applied: ReadonlyChannel<EmptyOr<TApplied>>;
    /** Edit through the text input; the feedback says what became of it. */
    readonly edit: (input: string) => void;
    /**
     * Set the semantic operands directly, as a multi-value control does.
     * Answers with the refusals the predicate incurred — empty when applied.
     * Operands the field's kind rejects are reported in the feedback and
     * apply nothing.
     */
    readonly set: (operands: readonly PredicateOperand[]) => readonly SourceRefusal[];
    /** Remove the predicate, distinct from an empty edit. */
    readonly clear: () => readonly SourceRefusal[];
    /**
     * The further conjuncts at the handle's address — those it does not
     * edit — in canonical order, each with its `nth` there. Empty while the
     * address holds one conjunct or none.
     */
    readonly others: ReadonlyChannel<readonly FurtherConjunct[]>;
    /** The `nth` of the conjunct the handle edits, 0 while none stands. */
    readonly nth: ReadonlyChannel<number>;
};
/**
 * One conjunct at a filter address that its handle does not edit: its
 * place among the address's conjuncts in canonical order, what a command
 * names it by, and its canonical operands.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FurtherConjunct = {
    readonly nth: number;
    readonly operands: readonly PredicateOperand[];
};
/** Configuration of one filter record. */
export type FilterInputConfig = {
    /** The schema the field is read through. */
    readonly schema: Schema<readonly SchemaFieldDefinition[]>;
    /** The field the record addresses. */
    readonly field: string;
    /** The operator the record addresses. */
    readonly operator: PredicateOperator;
    /** Where an applied predicate goes: the provider's two predicate commands. */
    readonly host: Pick<ProviderHost, "setPredicate" | "removePredicate">;
    /**
     * The conjuncts at the record's address as the query stands, in canonical
     * order: where the record finds the place of the conjunct it edits.
     */
    readonly readConjuncts: () => readonly Predicate[];
};
/** One filter record, with what only its owner reads and calls. */
export type FilterInput = Omit<FilterHandle<unknown>, "others" | "nth"> & {
    /**
     * The predicate the record has applied, as it built it, or the one it is
     * applying while the host hears it.
     */
    readonly predicate: Predicate | null;
    /**
     * Adopt the authoritative applied predicate — the query moved under the
     * record. Stale input and feedback are discarded, never replayed; the
     * predicate must address this record's field and operator.
     */
    readonly setApplied: (applied: Predicate | null) => void;
    /**
     * End the input session, as leaving the input or submitting its form
     * does. Within one session, the first typed edit that moves the query
     * enters history as the policy says and every later one replaces that
     * entry; the next edit after the session ends is a step of its own. A
     * discrete `set`, a `clear` and a move of the query under the record end
     * it too.
     *
     * @note Typing back to the value applied before the session began still
     * leaves its one entry, identical to the one before it, so Back takes one
     * step more than it seems to need.
     */
    readonly endSession: () => void;
};
/**
 * One field's handles, keyed by the operators the field kind table declares
 * for its kind. Written as a conditional so the kind resolves to its
 * literal before the operators are looked up.
 */
type HandlesOfField<TDefinition extends SchemaFieldDefinition> = TDefinition extends {
    readonly kind: infer TKind extends FieldKind;
} ? {
    readonly [TOperator in FieldKindOperators[TKind]]: FilterHandle<AppliedOf<TDefinition>>;
} : never;
/**
 * A root's filter handles, keyed by field and its legal operators — the
 * operators the field kind table declares for the field's kind.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FilterHandles<TFields extends readonly SchemaFieldDefinition[]> = {
    readonly [TDefinition in TFields[number] as TDefinition["field"]]: HandlesOfField<TDefinition>;
};
/**
 * Configuration of one root's filter records.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FilterInputsConfig<TFields extends readonly SchemaFieldDefinition[], TRow extends object = RowRecord> = {
    /** The provider the records edit, through its internal host. */
    readonly host: ProviderHost<TFields, TRow>;
};
/**
 * The filter records of one mounted root: one per field and legal
 * operator, and the observation that keeps their applied mirrors in step
 * with the provider's query.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type FilterInputs<TFields extends readonly SchemaFieldDefinition[]> = {
    readonly handles: FilterHandles<TFields>;
    /**
     * Follow the provider's query: an adopted location, a saved view or a
     * reset moves the applied predicates, and every record adopts its own.
     * The release stops following.
     */
    readonly observe: () => () => void;
    /**
     * End every record's input session, as leaving an input or submitting
     * the form does: the next edit of each typed value — text, a number or a
     * date — is a history step of its own, where a session's later edits
     * replace its first.
     *
     * @note A session that types back to the value applied before it began
     * still leaves its one entry, identical to the one before it, so Back
     * takes one step more than it seems to need; stepping back over it needs
     * a location that can move back through history.
     */
    readonly endSessions: () => void;
};
export {};
