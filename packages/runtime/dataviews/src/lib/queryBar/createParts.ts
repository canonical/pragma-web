import type { BindingContext } from "../machine/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import createChipCommands from "./createChipCommands.js";
import createClauseEdit from "./createClauseEdit.js";
import createEditSession from "./createEditSession.js";
import createQueryBarScope from "./createQueryBarScope.js";
import createQueryBarView from "./createQueryBarView.js";
import createSuggestionList from "./createSuggestionList.js";
import type { QueryBarConfig, QueryBarParts } from "./types.js";

/**
 * Create the pieces a query bar is made of, each over the ones it needs.
 *
 * @param context - The provider, and the root's words and announcer.
 * @param config - The presets of the bar's fields.
 * @param isScripted - Whether scripts ran: links are for before.
 * @returns The pieces.
 */
export default function createParts<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  context: BindingContext<TFields, TRow>,
  config: QueryBarConfig,
  isScripted: () => boolean,
): QueryBarParts {
  const scope = createQueryBarScope(context, config);
  const editing = createEditSession();
  const list = createSuggestionList(scope, editing);
  const clause = createClauseEdit(scope, editing, list);
  return {
    scope,
    editing,
    list,
    clause,
    chips: createChipCommands(scope, editing, clause),
    view: createQueryBarView(scope, editing, list, isScripted),
  };
}
