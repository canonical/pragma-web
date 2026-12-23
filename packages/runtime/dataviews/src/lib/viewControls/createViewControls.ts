import {
  type BindingContext,
  createMachine,
  type FocusTarget,
} from "../machine/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import { describeViewStatus, type ViewOutcome } from "../views/index.js";
import listViewActions from "./listViewActions.js";
import listViewNotices from "./listViewNotices.js";
import presentViewDialogs from "./presentViewDialogs.js";
import spellSubmitId from "./spellSubmitId.js";
import type {
  OpenViewDialog,
  ViewAction,
  ViewActionId,
  ViewControls,
  ViewControlsState,
  ViewDialogId,
} from "./types.js";

/** The id of the select. */
const PICKER_ID = "view";

/**
 * Create the machine of a root's saved views: the provider's own views, with
 * which dialog stands open, what was typed in it, and where focus goes once a
 * dialog closes or a button that had it can no longer take it.
 *
 * After a save finds the view changed elsewhere, the stored view is the open
 * one: saving overwrites it, and reverting discards the changes. A dialog
 * closes as its view is deleted, or another is opened; an answer that arrives
 * after its dialog closed changes nothing in the next.
 *
 * @note Impure: holds the above, observes the provider's views and
 * preferences while observed, and commands write to their store.
 *
 * @param context - The provider, and the root's words.
 * @returns The machine.
 * @throws When the provider was given no views.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createViewControls<
  TFields extends readonly SchemaFieldDefinition[],
  TRow extends object,
>(context: BindingContext<TFields, TRow>): ViewControls {
  const { views, store } = context.provider;
  if (views === null) {
    throw new Error(
      "the saved views' control requires the views port; pass views: createSavedViews(store) to createDataViewsProvider",
    );
  }
  const { preferences } = store;
  let { messages } = context;
  let standing: OpenViewDialog | null = null;
  /** Counts the dialogs opened, so an answer finds its own. */
  let opened = 0;
  /** The control that has focus, or had it as it was pressed. */
  let held: string | null = null;
  /** Where focus returns once no command is in flight. */
  let returning: string | null = null;
  let focus: FocusTarget | null = null;

  const isPending = (): boolean =>
    views.state.get().command?.status === "pending";
  const isListed = (): boolean => views.state.get().listing.status === "ready";
  const readReason = (): string | null =>
    preferences.state.get().presentationReason;
  const listActions = (): readonly ViewAction[] =>
    listViewActions(
      views.state.get(),
      messages,
      views.state.get().listing.status === "failed" || readReason() !== null,
    );
  const isOffered = (id: string): boolean =>
    id === PICKER_ID
      ? isListed()
      : listActions().some((action) => action.id === id && !action.disabled);

  const present = (): ViewControlsState => {
    const state = views.state.get();
    const { listing, current, modified, command } = state;
    return {
      idle: listing.status === "idle",
      busy: listing.status === "pending" || isPending(),
      picker: {
        id: PICKER_ID,
        value: current?.id ?? "",
        options: [
          ...(current === null
            ? [{ value: "", label: messages.viewNone, disabled: true }]
            : []),
          ...state.views.map(({ id, name }) => ({
            value: id,
            label: name,
            disabled: false,
          })),
        ],
        disabled: !isListed(),
        note: modified ? messages.viewModified : null,
      },
      actions: listActions(),
      dialogs: presentViewDialogs(current, standing, messages),
      pending: isPending(),
      status: describeViewStatus(command, modified, messages),
      notices: listViewNotices(state, readReason(), messages),
      focus,
    };
  };

  /**
   * Ask for the focus a command or a dialog took: back where it was, or on the
   * select, or on the button that tries again while the select is disabled. An
   * open dialog keeps it, and a command in flight holds the return back.
   */
  const placeFocus = (): void => {
    if (standing !== null) return;
    if (isPending()) {
      returning ??= held;
      return;
    }
    const isStranded = held !== null && !isOffered(held);
    const from = returning ?? (isStranded ? held : null);
    if (from === null) return;
    focus = { kind: "first", ids: [from, PICKER_ID, "refresh"] };
    returning = null;
    if (isStranded) held = null;
  };
  /** Close the dialog that stands open, whose button takes the focus back. */
  const closeDialog = ({ id }: OpenViewDialog): void => {
    returning = id;
    standing = null;
    placeFocus();
  };
  /** Take in a move of the views, which can take the dialog's own away. */
  const followViews = (): void => {
    const { current } = views.state.get();
    if (
      standing !== null &&
      standing.viewId !== null &&
      standing.viewId !== current?.id
    ) {
      closeDialog(standing);
    }
    placeFocus();
  };

  const machine = createMachine({
    read: present,
    follow: () => {
      const hear = (): void => {
        followViews();
        machine.publish();
      };
      const stops = [
        views.observe(),
        views.state.subscribe(hear),
        preferences.state.subscribe(hear),
      ];
      return () => {
        for (const stop of stops) stop();
      };
    },
    catchUp: () => {
      followViews();
      // Nobody has focus in a control that was not there.
      held = null;
      returning = null;
      focus = null;
    },
    rest: () => {},
  });
  const { command } = machine;

  const openDialog = (id: ViewDialogId): void => {
    opened += 1;
    const { current } = views.state.get();
    standing = {
      id,
      viewId: id === "save-as" || current === null ? null : current.id,
      typed: null,
      refusal: null,
    };
  };
  /** What an action does. */
  const act = (id: ViewActionId): void => {
    switch (id) {
      case "save":
        void views.save();
        return;
      case "revert":
        views.revert();
        return;
      case "refresh":
        views.refresh();
        preferences.refresh();
        return;
      default:
        openDialog(id);
    }
  };
  /** Take in what the store answered the dialog opened as this one. */
  const settle = command((asked: number, outcome: ViewOutcome): void => {
    if (standing === null || asked !== opened) return;
    if (outcome.status === "invalid") {
      standing = {
        ...standing,
        refusal: messages.viewNameRefused(outcome.reason),
      };
      return;
    }
    // A name can be tried again after a conflict or a failure; a deletion is
    // asked about again.
    if (outcome.status === "saved" || standing.id === "remove") {
      closeDialog(standing);
      return;
    }
    // The button that submitted it was disabled meanwhile.
    focus = { kind: "control", id: spellSubmitId(standing.id) };
  });
  /** Run the command the standing dialog is about. */
  const answer = ({ id, typed }: OpenViewDialog): Promise<ViewOutcome> => {
    if (id === "remove") return views.remove();
    if (id === "save-as") return views.saveAs(typed ?? "");
    return views.rename(typed ?? views.state.get().current?.name ?? "");
  };

  return {
    state: machine.state,
    observe: machine.observe,
    update: command((next) => {
      messages = next.messages ?? messages;
    }),
    open: (viewId) => {
      void views.open(viewId);
    },
    choose: command((actionId) => {
      held = actionId;
      act(actionId);
      placeFocus();
    }),
    type: command((text) => {
      if (standing === null) return;
      standing = { ...standing, typed: text, refusal: null };
    }),
    submit: command(() => {
      if (standing === null) return;
      const asked = opened;
      // Cleared before it is asked again, so the same refusal is told again.
      standing = { ...standing, refusal: null };
      void answer(standing).then((outcome) => settle(asked, outcome));
    }),
    close: command((dialogId) => {
      if (standing?.id === dialogId) closeDialog(standing);
    }),
    arrive: command((controlId) => {
      held = controlId;
      // A reader who went on to another control stays there.
      if (controlId !== returning) returning = null;
    }),
    leave: command(() => {
      held = null;
    }),
    focused: command(() => {
      focus = null;
    }),
  };
}
