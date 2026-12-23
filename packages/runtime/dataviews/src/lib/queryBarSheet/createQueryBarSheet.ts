import { readAnswerCount } from "../clauses/index.js";
import {
  type BindingContext,
  createMachine,
  createScope,
  type FocusTarget,
} from "../machine/index.js";
import type { Predicate } from "../query/index.js";
import { findStandingDraft } from "../queryBar/index.js";
import { UNKNOWN_COUNT } from "../result/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { FILTERS_ID } from "./constants.js";
import createFilterWalk from "./createFilterWalk.js";
import type {
  QueryBarSheet,
  QueryBarSheetConfig,
  QueryBarSheetState,
} from "./types.js";

/**
 * Create the sheet of a narrow query bar: the bar's clauses, the count of what
 * they find, "Add filter", and the commands that move them. It is a machine of
 * its own, so that a bar that is never narrow can go without it. It holds the
 * filter being built alone, and reads the rest from the bar and the store.
 *
 * @note Impure: holds the filter being built, and observes the bar and the
 * store while observed.
 *
 * @param context - The provider, and the root's words and the announcer.
 * @param config - The bar.
 * @returns The sheet.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createQueryBarSheet<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  context: BindingContext<TFields, TRow>,
  { bar }: QueryBarSheetConfig,
): QueryBarSheet {
  const scope = createScope(context);
  const { group, outcome } = scope;
  const result = context.provider.store.result.state;
  let isOpen = false;
  let focus: FocusTarget | null = null;
  /** The query as it was seen last, to tell its own changes from the rest. */
  let { slice } = group.state.get();

  /** Ask for the first of these controls, or for the filters after them. */
  const askFocus = (...ids: readonly (string | undefined)[]): void => {
    focus = {
      kind: "first",
      ids: [...ids.filter((id) => id !== undefined), FILTERS_ID],
    };
  };
  const walk = createFilterWalk(scope, {
    onFocus: (id) => {
      focus = { kind: "control", id };
    },
    onAdded: (predicate: Predicate) => {
      const standing = findStandingDraft(group.state.get(), predicate);
      const { clauses } = bar.state.get();
      // Gone already where the page rewrote the query as it was told.
      askFocus(clauses.find(({ id }) => id === standing?.origin?.id)?.removeId);
    },
  });

  /** Say what a change made inside the open sheet, not by it, brings. */
  const followQuery = (): void => {
    const before = slice;
    slice = group.state.get().slice;
    if (slice === before || !isOpen || machine.isCommanding()) return;
    const { messages, names } = scope.readWords();
    outcome.say((count) =>
      messages.resultsUpdated({ count, noun: names.noun }),
    );
  };

  const machine = createMachine<QueryBarSheetState>({
    read: () => {
      const { clauses, clearFiltersHref } = bar.state.get();
      const count = readAnswerCount(result.get()) ?? UNKNOWN_COUNT;
      return {
        clauses,
        clearHref: clearFiltersHref,
        resultsLabel: scope.readWords().messages.showResults({ count }),
        walk: walk.read(),
        filtersId: FILTERS_ID,
        focus,
      };
    },
    follow: () => {
      const stops = [
        // It also says what waits for the result, the sheet's words included.
        bar.observe(),
        bar.state.subscribe(machine.publish),
        group.state.subscribe(followQuery),
        result.subscribe(() => {
          walk.follow();
          machine.publish();
        }),
      ];
      return () => {
        for (const stop of stops) stop();
      };
    },
    catchUp: () => {
      // Nobody has focus in a control that was not there.
      walk.arrive(null);
      walk.follow();
      focus = null;
      slice = group.state.get().slice;
      // Words of a command nobody observed are not said later.
      outcome.drop();
    },
    rest: outcome.drop,
  });
  const { command } = machine;

  return {
    state: machine.state,
    observe: machine.observe,
    update: command(scope.update),
    setOpen: command((open) => {
      isOpen = open;
      if (open) return;
      walk.drop();
      focus = null;
    }),
    remove: command((clauseId) => {
      const { clauses } = bar.state.get();
      const index = clauses.findIndex(({ id }) => id === clauseId);
      const before = group.state.get();
      bar.remove(clauseId);
      // Refused, the clause stands, and the bar says why.
      if (group.state.get() === before) return;
      const { clauses: rest } = bar.state.get();
      const next = rest.at(index) ?? rest.at(index - 1);
      askFocus(next?.removeId);
    }),
    clear: command(() => {
      const refusals = group.clear(["filter"]);
      if (refusals.length > 0) {
        scope.sayRefusals(refusals);
        return;
      }
      const { messages, names } = scope.readWords();
      outcome.say((count) =>
        messages.filtersCleared({ count, noun: names.noun }),
      );
      askFocus();
    }),
    startWalk: command(walk.startWalk),
    goBack: command(walk.goBack),
    choose: command(walk.choose),
    type: command(walk.type),
    add: command(walk.add),
    cancel: command(walk.cancel),
    press: command(walk.press),
    arrive: command(walk.arrive),
    leave: command(() => walk.arrive(null)),
    focused: command(() => {
      focus = null;
    }),
  };
}
