import { assertInvariant } from "../assertion/index.js";
import { readDraftId } from "../clauses/index.js";
import { type BindingContext, createMachine } from "../machine/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { ENTRY_ID } from "./constants.js";
import createControlKeys from "./createControlKeys.js";
import createEntryKeys from "./createEntryKeys.js";
import createParts from "./createParts.js";
import createQueryFollower from "./createQueryFollower.js";
import isSelectable from "./isSelectable.js";
import readStopItem from "./readStopItem.js";
import type {
  LocatedControl,
  QueryBar,
  QueryBarConfig,
  QueryBarState,
} from "./types.js";

/** The session's item a control belongs to: a chip has one for all its parts. */
const readItem = (control: LocatedControl): string | null => {
  if (control.kind === "entry") return ENTRY_ID;
  if (control.kind === "other") return null;
  return control.clause.entry?.id ?? readStopItem(control.clause);
};

/**
 * Create the query bar of one root: the clauses of the query as data, the
 * one being edited, its suggestions and notices, and the commands that move
 * them. It reads the query from the store each time and holds its edit
 * alone; the binding draws the state, moves focus where it says, and tells
 * it where focus went.
 *
 * @note Impure: holds the edit under way, and subscribes to the store while
 * observed.
 *
 * @param context - The provider, and the root's words and announcer.
 * @param config - The presets of the bar's fields.
 * @returns The query bar.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createQueryBar<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(
  context: BindingContext<TFields, TRow>,
  config: QueryBarConfig = {},
): QueryBar {
  const parts = createParts(context, config, (): boolean =>
    machine.wasObserved(),
  );
  const { scope, editing, list, clause, chips, view } = parts;
  const { group, host, outcome } = scope;
  const follower = createQueryFollower(scope, editing, view, (): boolean =>
    machine.isCommanding(),
  );
  const pressControl = createControlKeys({
    ...parts,
    pressInEdit: createEntryKeys(scope, editing, list, clause),
  });
  /**
   * Where focus is: on the query, that is the entry or a clause, on another
   * control of the bar, such as Clear, or outside it.
   */
  let focusAt: "query" | "aside" | "outside" = "query";

  /**
   * Take in a change; once focus left the query, it asks for none. The bar's
   * other controls go with the last clause, and focus on them moves on.
   */
  const takeIn = (follow: () => void): void => {
    const wish = editing.readWish();
    follow();
    const isKept =
      focusAt === "query" || (focusAt === "aside" && !view.read().clearable);
    if (!isKept) editing.wish(wish);
    machine.publish();
  };

  const machine = createMachine<QueryBarState>({
    read: view.read,
    follow: () => {
      const stops = [
        host.transitions.subscribe(() => takeIn(follower.followTransition)),
        group.state.subscribe(() =>
          takeIn(() => follower.followQuery({ isMissed: false })),
        ),
        context.provider.store.result.state.subscribe(() => {
          outcome.settle();
          machine.publish();
        }),
      ];
      return () => {
        for (const stop of stops) stop();
      };
    },
    catchUp: () => {
      // Nobody has focus in a part that was not there.
      focusAt = "outside";
      editing.closeList();
      follower.followTransition();
      follower.followQuery({ isMissed: true });
      editing.wish(null);
      // Words of a command nobody observed are not said later.
      outcome.drop();
    },
    rest: outcome.drop,
  });
  /** A command, which says what it did before what now contradicts. */
  const command = <TArgs extends readonly unknown[], TResult>(
    run: (...args: TArgs) => TResult,
  ) =>
    machine.command((...args: TArgs): TResult => {
      const result = run(...args);
      follower.sayContradictions();
      return result;
    });

  /** A press outside the open list, which closes it as focus leaving does. */
  const pressCommand = <TArgs extends readonly unknown[]>(
    run: (...args: TArgs) => void,
  ) =>
    command((...args: TArgs): void => {
      editing.closeList();
      run(...args);
    });

  return {
    state: machine.state,
    observe: machine.observe,
    update: command(scope.update),
    type: command((entryId, text) => {
      const { kind } = view.locate(entryId);
      assertInvariant(
        kind === "entry" || kind === "edit" ? kind : null,
        `no text field "${entryId}" stands`,
      );
      const session = editing.read();
      const isText = entryId === ENTRY_ID;
      // Put back as it was, as by a paste over itself: a refusal stands.
      if (text === (isText ? session.text : session.typed)) return;
      editing.moveList({
        at: isText ? "entry" : "edit",
        isDismissed: false,
        highlighted: null,
      });
      if (!isText) {
        clause.typePart(text);
        return;
      }
      if (session.activeItem !== ENTRY_ID) {
        editing.dispatch({ type: "moveStop", item: ENTRY_ID });
      }
      editing.dispatch({ type: "typeText", text });
      // Typing there, focus is there.
      editing.wish(null);
    }),
    press: command(pressControl),
    highlight: command((optionId) => {
      editing.moveList({ highlighted: optionId });
    }),
    choose: command((optionId) => {
      const option = assertInvariant(
        list.listOptions().find(({ id }) => id === optionId),
        `no option "${optionId}" is offered`,
      );
      if (!isSelectable(option)) return;
      editing.moveList({ highlighted: null });
      clause.choose(option.choice);
    }),
    edit: pressCommand((partId) => {
      const control = view.locate(partId);
      chips.edit(
        assertInvariant(
          control.kind === "part" ? control : null,
          `no part "${partId}" stands`,
        ),
      );
    }),
    remove: pressCommand(chips.remove),
    merge: pressCommand(chips.merge),
    clear: pressCommand(chips.clear),
    arrive: command((controlId) => {
      const control = view.locate(controlId);
      focusAt = control.kind === "other" ? "aside" : "query";
      // Focus is on its way: a press that ended elsewhere says nothing.
      const wanted = view.resolveFocus(view.listClauses());
      if (wanted?.kind === "control" && wanted.id !== controlId) return;
      const { activeItem, draft } = editing.read();
      const item = readItem(control);
      const isElsewhere = item !== null && item !== activeItem;
      if (
        isElsewhere &&
        draft !== null &&
        item !== `${readDraftId(draft)}:entry`
      ) {
        clause.end({ takesHighlighted: true });
      }
      const at =
        control.kind === "entry" || control.kind === "edit"
          ? control.kind
          : null;
      if (at !== editing.readList().at) {
        editing.closeList();
        editing.moveList({ at });
      }
      if (!isElsewhere) return;
      editing.dispatch({ type: "moveStop", item });
      // Focus is there already, unless what the ended clause wrote took it.
      if (view.locate(controlId).kind !== "other") editing.wish(null);
    }),
    leave: command(() => {
      focusAt = "outside";
      const waiting = editing.readWish();
      clause.end({ takesHighlighted: true });
      editing.closeList();
      // Ending a clause asks for none; a request already waiting is kept.
      editing.wish(waiting);
    }),
    setSearchOnly: command((next) => {
      if (next === editing.isSearchOnly()) return;
      const { activeItem, text } = editing.read();
      const applied = group.state.get().slice.search ?? "";
      if (next && activeItem !== ENTRY_ID) {
        clause.end();
        editing.dispatch({ type: "moveStop", item: ENTRY_ID });
      }
      // The search's chip is hidden: an empty entry shows it instead.
      const shown = next ? "" : applied;
      if (applied !== "" && text === shown) {
        editing.dispatch({ type: "typeText", text: next ? applied : "" });
      }
      editing.setSearchOnly(next);
      editing.wish(null);
    }),
    focused: command(() => {
      // Sent past the bar, focus left it, even where nothing took it.
      if (editing.readWish()?.kind === "beyond") focusAt = "outside";
      editing.settleFocus();
    }),
  };
}
