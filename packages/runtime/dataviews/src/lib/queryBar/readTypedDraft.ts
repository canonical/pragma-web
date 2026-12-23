import {
  type QueryBarOption,
  type QueryBarPart,
  writeChoice,
} from "../clauses/index.js";
import type { ScopeWords } from "../machine/index.js";
import type { SourceCapabilities } from "../source/index.js";
import findSpelledOption from "./findSpelledOption.js";
import isSelectable from "./isSelectable.js";
import readOpeningText from "./readOpeningText.js";
import type { PredicateDraft } from "./types.js";

/** What typed text is read into, and what it is read by. */
type ReadTypedDraftConfig = {
  readonly draft: PredicateDraft;
  readonly part: QueryBarPart;
  readonly typed: string;
  /** The options the part suggests for that text. */
  readonly options: readonly QueryBarOption[];
  readonly words: ScopeWords;
  readonly capabilities: SourceCapabilities;
};

/** A clause, or why what is typed cannot be read into it. */
type TypedDraft = PredicateDraft | { readonly reason: string };

/** A typed value: a preset by its name, or what the field's kind reads. */
const readTypedValue = ({
  draft,
  typed,
  options,
  words,
  capabilities,
}: ReadTypedDraftConfig): TypedDraft => {
  const { schema, messages } = words;
  const presets = options.filter(({ choice }) => choice.kind === "preset");
  const named = findSpelledOption(presets, typed);
  if (named !== undefined) {
    return writeChoice(draft, named.choice, schema, capabilities);
  }
  const read = schema.validateInput(
    draft.field,
    typed,
    messages.decimalSeparator,
  );
  if (read.status === "valid") return { ...draft, operands: read.operands };
  // Text only one preset answers to is that preset.
  const [only, ...others] = presets;
  if (only !== undefined && others.length === 0) {
    return writeChoice(draft, only.choice, schema, capabilities);
  }
  return {
    reason:
      read.status === "invalid"
        ? read.reason
        : messages.filterIncomplete(false),
  };
};

/**
 * Read what is typed into the clause: an option it spells whole, a preset,
 * or a typed value. Text that spells none of its part's options changes
 * nothing, and neither does the value the entry opened with. Pure, save for
 * a preset, which resolves as it is read.
 *
 * @param config - The clause, its part, the text and the options for it.
 * @returns The clause as typed, or why the value cannot be read.
 */
export default function readTypedDraft(
  config: ReadTypedDraftConfig,
): TypedDraft {
  const { draft, part, typed, options, words, capabilities } = config;
  const definition = words.schema.findField(draft.field);
  if (part !== "value" || definition?.kind === "choices") {
    const exact = findSpelledOption(options.filter(isSelectable), typed);
    return exact === undefined
      ? draft
      : writeChoice(draft, exact.choice, words.schema, capabilities);
  }
  return typed.trim() === "" || typed === readOpeningText(draft, part, words)
    ? draft
    : readTypedValue(config);
}
