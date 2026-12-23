import {
  countAppliedFilters,
  dropRefusedParams,
  listChipClauses,
  type QueryClause,
  spellCommandHref,
} from "../clauses/index.js";
import type { QueryCommand } from "../query/index.js";
import { QUERY_KEYS } from "../wire/index.js";
import { ENTRY_ID } from "./constants.js";
import listNotices from "./listNotices.js";
import presentClause from "./presentClause.js";
import presentDraft from "./presentDraft.js";
import readClauseStop from "./readClauseStop.js";
import type {
  EditSession,
  FocusWish,
  QueryBarClause,
  QueryBarScope,
  QueryBarView,
  SuggestionList,
} from "./types.js";

/** The part of a chip a wish names, a range's bound by its operator. */
const findWished = (
  clause: QueryBarClause | undefined,
  { part, operator }: Extract<FocusWish, { readonly kind: "part" }>,
): string | undefined => {
  const bound = operator === "lte" ? "upper" : "lower";
  return (
    clause?.parts.find(
      ({ id }) => part === "value" && id === `${clause.id}:${bound}`,
    ) ?? clause?.parts.find((one) => one.part === part)
  )?.id;
};

/**
 * Create the bar as its state shows it: the clauses, the entry, the
 * suggestions and the notices, where each link leads before scripts run,
 * and which control an id names.
 *
 * @param scope - The query and the words.
 * @param editing - The edit under way, and how the bar stands.
 * @param list - The suggestions.
 * @param isScripted - Whether scripts ran: links are for before.
 * @returns The view.
 */
export default function createQueryBarView(
  scope: QueryBarScope,
  editing: EditSession,
  list: SuggestionList,
  isScripted: () => boolean,
): QueryBarView {
  const { group, host } = scope;

  const spellCommand = (command: QueryCommand): string | null =>
    isScripted() ? null : spellCommandHref(group, command);

  const spellRemoval = (clause: QueryClause): string | null => {
    if (clause.kind === "search") {
      return spellCommand({ kind: "setSearch", search: "" });
    }
    if (clause.kind !== "refused") {
      const remove = [...clause.refs];
      return spellCommand({ kind: "editPredicates", remove, add: [] });
    }
    if (isScripted()) return null;
    const params = host.navigation.read();
    params.delete(clause.issue.parameter);
    return host.navigation.spellHref?.(params) ?? null;
  };

  const listClauses = (): readonly QueryBarClause[] => {
    const words = scope.readWords();
    const open = editing.readOpen();
    const applied = listChipClauses(group.state.get()).map((clause) =>
      presentClause(
        clause,
        open?.draft.origin?.id === clause.id ? open : null,
        spellRemoval(clause),
        words,
      ),
    );
    return open?.draft.kind === "predicate" && open.draft.origin === null
      ? [...applied, presentDraft(open.draft, open, null, words)]
      : applied;
  };

  const findControl = (
    item: string,
    clauses: readonly QueryBarClause[],
  ): string | null => {
    if (item === ENTRY_ID) return ENTRY_ID;
    const clause = clauses.find(
      ({ id, entry, removeId }) =>
        id === item || entry?.id === item || removeId === item,
    );
    // Narrow, the chips are in the sheet: the entry alone stands.
    return clause === undefined || editing.isSearchOnly()
      ? null
      : readClauseStop(clause);
  };

  const resolveFocus: QueryBarView["resolveFocus"] = (clauses) => {
    const wish = editing.readWish();
    if (wish === null || wish.kind === "beyond") return wish;
    const { item } = wish;
    // Narrow, a clause's parts are in the sheet, as its controls are.
    const wished =
      wish.kind === "part" && !editing.isSearchOnly()
        ? findWished(
            clauses.find(({ id }) => id === item),
            wish,
          )
        : undefined;
    return {
      kind: "control",
      id: wished ?? findControl(item, clauses) ?? ENTRY_ID,
    };
  };

  return {
    listClauses,
    findControl: (item) => findControl(item, listClauses()),
    resolveFocus,
    locate: (controlId) => {
      if (controlId === ENTRY_ID) return { kind: "entry" };
      for (const clause of listClauses()) {
        if (clause.entry?.id === controlId) return { kind: "edit", clause };
        if (clause.removeId === controlId) return { kind: "remove", clause };
        const part = clause.parts.find(({ id }) => id === controlId);
        if (part !== undefined) return { kind: "part", clause, part };
      }
      return { kind: "other" };
    },
    read: () => {
      const { slice, refused } = group.state.get();
      const session = editing.read();
      const clauses = listClauses();
      // Before scripts run, a plain input submits the search that applies.
      const text =
        isScripted() || editing.isTouched()
          ? session.text
          : (slice.search ?? "");
      return {
        clauses,
        text,
        suggestions: list.read(),
        notices: listNotices(scope, editing.readOpen(), spellCommand),
        clearable: clauses.some(({ kind }) => kind !== "draft") || text !== "",
        clearHref: dropRefusedParams(
          spellCommand({ kind: "clear", paths: ["filter", "search"] }),
          refused,
          [],
        ),
        clearFiltersHref: dropRefusedParams(
          spellCommand({ kind: "clear", paths: ["filter"] }),
          refused,
          [QUERY_KEYS.search],
        ),
        applied: countAppliedFilters(listChipClauses(group.state.get())),
        searchOnly: editing.isSearchOnly(),
        tabStop: findControl(session.activeItem, clauses) ?? ENTRY_ID,
        focus: resolveFocus(clauses),
      };
    },
  };
}
