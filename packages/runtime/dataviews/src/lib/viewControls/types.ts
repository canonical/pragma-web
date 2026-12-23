/**
 * The saved views' controls as data: the select, the buttons and when each
 * does something, the dialogs that name a view or ask before one is deleted,
 * and what the control says of its last command and of what is wrong.
 */

import type { FocusCommands, FocusState, Machine } from "../machine/index.js";

/** A dialog of the control, by the id of the button that opens it. */
export type ViewDialogId = "save-as" | "rename" | "remove";

/** One of the control's buttons. */
export type ViewActionId = "save" | "revert" | "refresh" | ViewDialogId;

/** A button of the control. */
export type ViewAction = {
  readonly id: ViewActionId;
  readonly label: string;
  readonly disabled: boolean;
  /**
   * Whether it opens the dialog of its own id. The platform opens it, as the
   * button's `command`; the machine is told with `choose`.
   */
  readonly opensDialog: boolean;
};

/** What every dialog of the control says. */
type ViewDialog = {
  /** The id of the button that opens it. */
  readonly id: ViewDialogId;
  /** What names it: the question, where it asks one. */
  readonly title: string;
  /** The text of the button that answers it. */
  readonly submit: string;
  /** Whether it stands open; a binding closes one that no longer does. */
  readonly open: boolean;
};

/** A dialog that asks for a view's name. */
export type ViewNameDialog = ViewDialog & {
  /**
   * The id of the button that submits it. That button is disabled while the
   * command runs, so the machine asks for its focus back where that fails.
   */
  readonly submitId: string;
  /** The name as typed, or the one it starts with. */
  readonly name: string;
  /**
   * Why the name was refused, until it is edited or submitted again. A binding
   * reports it as the input's own validity, which takes the focus there.
   */
  readonly refusal: string | null;
};

/**
 * What the saved views' control shows.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ViewControlsState = FocusState & {
  /**
   * True until something observes the views, so always on a server: show only
   * that they need scripts.
   */
  readonly idle: boolean;
  /** Whether the views, or a command's outcome, are awaited. */
  readonly busy: boolean;
  readonly picker: {
    readonly id: string;
    /** The open view's id, or empty with none open. */
    readonly value: string;
    /** The views by name; with none open, first what says so. */
    readonly options: readonly {
      readonly value: string;
      readonly label: string;
      readonly disabled: boolean;
    }[];
    readonly disabled: boolean;
    /** That the query moved from the open view, or null. */
    readonly note: string | null;
  };
  readonly actions: readonly ViewAction[];
  readonly dialogs: {
    readonly saveAs: ViewNameDialog;
    /** Null with no view open, as the next is. */
    readonly rename: ViewNameDialog | null;
    readonly remove: ViewDialog | null;
  };
  /** Whether a command is in flight; no dialog can be answered meanwhile. */
  readonly pending: boolean;
  /** For a status region: the last command, empty with nothing to say. */
  readonly status: string;
  /** For a status region: what keeps the views from being read or saved. */
  readonly notices: readonly string[];
};

/**
 * The saved views' control: what each button does, what a dialog's answer
 * leads to, and where focus goes when a dialog closes or a button that had it
 * is disabled or leaves. That focus was lost, so move it with `onlyIfLost`,
 * once the dialogs that no longer stand open are closed.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export type ViewControls = Machine<ViewControlsState> &
  FocusCommands & {
    /** Open a view, by its id. */
    readonly open: (viewId: string) => void;
    /** A button was pressed. */
    readonly choose: (actionId: ViewActionId) => void;
    /** The name in the open dialog changed. */
    readonly type: (text: string) => void;
    /** The open dialog was answered. */
    readonly submit: () => void;
    /**
     * The platform closed a dialog: Escape, or its cancel button. Chromium
     * tells it a frame late, so call this only while the dialog is closed: it
     * may have been opened again.
     */
    readonly close: (dialogId: ViewDialogId) => void;
    /** Focus is on the select or a button. */
    readonly arrive: (controlId: string) => void;
    /** Focus left the control. */
    readonly leave: () => void;
  };

/** The dialog that stands open, and what was done in it. */
export type OpenViewDialog = {
  readonly id: ViewDialogId;
  /** The view it is about; null for a new one. */
  readonly viewId: string | null;
  /** The name as edited; null until it is. */
  readonly typed: string | null;
  readonly refusal: string | null;
};
