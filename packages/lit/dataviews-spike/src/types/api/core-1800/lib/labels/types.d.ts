/**
 * The names an application gives its data, per locale, over the defaults
 * its collection declares: what the records are called, each field and
 * each option. Data, not messages: the library's own words stay in the
 * messages record.
 */
import type { RecordNoun } from "../messages/index.js";
import type { PredicateOperand } from "../query/index.js";
import type { FieldNameOf, SchemaFieldDefinition } from "../schema/index.js";
/** The choices fields among a schema's fields. */
type ChoicesOf<TFields extends readonly SchemaFieldDefinition[]> = Extract<TFields[number], {
    readonly kind: "choices";
}>;
/**
 * A root's names for its collection's data, in the reader's language: each
 * one overrides what the collection declares. Keyed by field name, a dot
 * path read as one key: `fields["config.region"]`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type DataViewsLabels<TFields extends readonly SchemaFieldDefinition[] = readonly SchemaFieldDefinition[]> = {
    /** What the records are called. */
    readonly noun?: RecordNoun | undefined;
    /** Each field's label. */
    readonly fields?: {
        readonly [TName in FieldNameOf<TFields>]?: string | undefined;
    };
    /**
     * Each option's label, by its choices field, then its value: keyed by the
     * field's declared options, or by any text where the server owns them.
     */
    readonly options?: {
        readonly [TField in ChoicesOf<TFields> as TField["field"]]?: TField extends {
            readonly options: infer TOptions extends readonly (string | number)[];
        } ? {
            readonly [TValue in TOptions[number]]?: string | undefined;
        } : {
            readonly [value: string]: string | undefined;
        };
    };
};
/**
 * The names a root's parts use, resolved once: a root's labels over the
 * collection's, over each field's name and each option's value.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ResolvedLabels = {
    /**
     * What the records are called; undefined, as on the collection, leaves
     * each message its own word.
     */
    readonly noun: RecordNoun | undefined;
    /** A field's label, or its name. */
    readonly readFieldLabel: (field: string) => string;
    /** An option's label, or its value as text. */
    readonly readOptionLabel: (field: string, value: PredicateOperand) => string;
};
export {};
