import type { SuggestedFacets } from "../clauses/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import createOutcome from "./createOutcome.js";
import type { BindingContext, MachineScope } from "./types.js";

/**
 * Create what a machine over the query reads and speaks with: the query
 * group, the schema, the words as they were handed over last, the facets,
 * and the one way a clause's change or a refusal is said.
 *
 * @note Impure: holds the words, which `update` replaces, and announces.
 *
 * @param context - The provider, and the root's words and announcer.
 * @returns The scope.
 */
export default function createScope<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(context: BindingContext<TFields, TRow>): MachineScope {
  const { provider } = context;
  const schema: MachineScope["schema"] = provider.collection.schema;
  const group = provider.store.query;
  const result = provider.store.result.state;
  let { messages, names, announcer } = context;

  // Read as it speaks: a sheet that opens hands over its own announcer.
  const say = (text: string): void => announcer.announce(text);
  const outcome = createOutcome(result, say);

  return {
    group,
    schema,
    capabilities: provider.capabilities,
    outcome,
    say,
    readWords: () => ({ schema, messages, names }),
    readFacets: (): SuggestedFacets => {
      const { facets: latest, provenance } = result.get().outcome;
      const isAnswered = provenance?.slice === group.state.get().slice;
      return { latest, answered: isAnswered ? latest : null };
    },
    sayRefusals: (refusals) =>
      say(
        messages.filterRefused({
          reasons: refusals.map(({ reason }) => reason),
          retained: true,
        }),
      ),
    sayClause: (kind, clause) =>
      outcome.say((count) =>
        messages[kind]({ clause, count, noun: names.noun }),
      ),
    update: (next) => {
      messages = next.messages ?? messages;
      names = next.names ?? names;
      announcer = next.announcer ?? announcer;
    },
  };
}
