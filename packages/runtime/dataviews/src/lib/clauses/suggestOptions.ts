import type { ResolvedLabels } from "../labels/index.js";
import type { DataViewsMessages } from "../messages/index.js";
import type { PredicateOperand } from "../query/index.js";
import type { QueryBarPreset } from "../queryBar/index.js";
import type { Count, Facet } from "../result/index.js";
import type { Schema, SchemaFieldDefinition } from "../schema/index.js";
import {
  listOfferedOperators,
  type SourceCapabilities,
} from "../source/index.js";
import { OPERATOR_SYMBOLS } from "./constants.js";
import listFacetOptions from "./listFacetOptions.js";
import spellOperator from "./spellOperator.js";
import type {
  QueryBarDraft,
  QueryBarOption,
  QueryBarPart,
  SuggestedFacets,
} from "./types.js";

/** What the suggestions are read from. */
type SuggestOptionsConfig = {
  /** The part being typed: the free-text entry's is the field. */
  readonly part: QueryBarPart;
  /** The clause in the chip's Entry, or null in the free-text entry. */
  readonly draft: QueryBarDraft | null;
  /** What is typed in the entry that has the part. */
  readonly typed: string;
  readonly schema: Schema<readonly SchemaFieldDefinition[]>;
  readonly capabilities: SourceCapabilities;
  readonly messages: DataViewsMessages;
  readonly names: ResolvedLabels;
  readonly facets: SuggestedFacets;
  /** The draft's field's presets, offered first among its values. */
  readonly presets: readonly QueryBarPreset[];
  /** What narrows the presets: what is typed, less the value an edit opens with. */
  readonly presetFilter: string;
};

/** Whether a label holds what is typed, case aside. */
const isTyped = (label: string, typed: string): boolean =>
  label.toLocaleLowerCase().includes(typed.trim().toLocaleLowerCase());

/** The fields any operator is offered on, each named by its label. */
const suggestFields = ({
  draft,
  typed,
  schema,
  capabilities,
  names,
}: SuggestOptionsConfig): QueryBarOption[] =>
  schema.fields
    .filter(
      (definition) => listOfferedOperators(definition, capabilities).length > 0,
    )
    .map(
      ({ field }): QueryBarOption => ({
        id: field,
        label: names.readFieldLabel(field),
        current: draft?.kind === "predicate" && draft.field === field,
        choice: { kind: "field", field },
      }),
    )
    .filter(({ label }) => isTyped(label, typed));

/**
 * The operators offered on the draft's field, worded as spoken with the
 * shown symbol as a hint where it differs, narrowed by their words or the
 * symbols typed for them; presence offers a value and no value as two.
 */
const suggestOperators = (
  definition: SchemaFieldDefinition,
  draft: Extract<QueryBarDraft, { readonly kind: "predicate" }>,
  { typed, capabilities, messages }: SuggestOptionsConfig,
): QueryBarOption[] =>
  listOfferedOperators(definition, capabilities)
    .flatMap((operator) => {
      const brought: readonly (readonly PredicateOperand[] | null)[] =
        operator === "isSet" ? [[true], [false]] : [null];
      return brought.map((operands): QueryBarOption => {
        const { shown, spoken } = spellOperator(
          operator,
          operands ?? [],
          messages,
        );
        const isHeld =
          draft.operator === operator &&
          (operands === null || draft.operands.at(0) === operands.at(0));
        return {
          id: operands === null ? operator : `${operator}:${operands.at(0)}`,
          label: spoken,
          hint: shown === spoken ? undefined : shown,
          current: draft.origin !== null && isHeld,
          choice: { kind: "operator", operator, operands },
        };
      });
    })
    .filter(
      ({ label, choice }) =>
        isTyped(label, typed) ||
        (choice.kind === "operator" &&
          typed.trim() !== "" &&
          OPERATOR_SYMBOLS[choice.operator].some(({ symbol }) =>
            symbol.startsWith(typed.trim()),
          )),
    );

/** How many matching records hold each option, by its text, where counted. */
const readCounts = (
  facet: Facet | undefined,
): ReadonlyMap<string, Count> | null =>
  facet?.kind === "values"
    ? new Map(facet.values.map(({ value, count }) => [String(value), count]))
    : null;

/**
 * A choice's options, declared or as the facets list them, each with its
 * count as a hint where the answered facets count it. An option the draft
 * holds is current.
 */
const suggestValues = (
  definition: Extract<SchemaFieldDefinition, { readonly kind: "choices" }>,
  draft: Extract<QueryBarDraft, { readonly kind: "predicate" }>,
  { typed, messages, names, facets }: SuggestOptionsConfig,
): QueryBarOption[] => {
  const { field } = definition;
  const options: readonly PredicateOperand[] =
    definition.options ?? listFacetOptions(facets.latest?.[field]);
  const counts = readCounts(facets.answered?.[field]);
  const held = new Set(draft.operands.map(String));
  return (
    options
      // Typed text finds an option by its label or by its value.
      .filter(
        (operand) =>
          isTyped(names.readOptionLabel(field, operand), typed) ||
          isTyped(String(operand), typed),
      )
      .map((operand): QueryBarOption => {
        const text = String(operand);
        const count = counts?.get(text);
        return {
          id: text,
          label: names.readOptionLabel(field, operand),
          hint:
            count === undefined || count.kind === "unknown"
              ? undefined
              : messages.recordCount({ count, noun: names.noun }),
          current: held.has(text),
          choice: { kind: "value", operand },
        };
      })
  );
};

/**
 * The suggestions for the part being typed, as the list's options: the
 * fields that offer an operator, the operators the source declares on the
 * draft's field, or its value's presets, then the options of a choice. A
 * typed value — a number, a date, text — takes its presets alone, and the
 * search takes none. Each narrows to what is typed and
 * carries what choosing it writes. Pure.
 *
 * @param config - The part, the draft, what is typed, and what the root knows.
 * @returns The options, in order.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function suggestOptions(
  config: SuggestOptionsConfig,
): readonly QueryBarOption[] {
  const { part, draft, schema } = config;
  if (part === "field") return suggestFields(config);
  if (draft?.kind !== "predicate") return [];
  const definition = schema.findField(draft.field);
  if (definition === undefined) return [];
  if (part === "operator") return suggestOperators(definition, draft, config);
  // A field's clause takes its value last: the search's part is its own.
  const presets = config.presets
    .map(
      (preset, index): QueryBarOption => ({
        id: `preset:${index}`,
        label: preset.label,
        choice: { kind: "preset", preset },
      }),
    )
    .filter(({ label }) => isTyped(label, config.presetFilter));
  return definition.kind === "choices"
    ? [...presets, ...suggestValues(definition, draft, config)]
    : presets;
}
