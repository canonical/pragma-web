import type { ViewControlsState } from "@canonical/dataviews-core/bindings";

/** What a dialog of the saved views is drawn from. */
export type ViewDialogProps<TDialog> = {
  readonly dialog: TDialog;
  /** The text of the button that closes it with no answer. */
  readonly cancel: string;
  /** Whether a command is in flight: no dialog can be answered meanwhile. */
  readonly pending: boolean;
  /** The dialog was answered. */
  readonly onAnswer: () => void;
  /** The platform told of a close: by Escape, or by the cancel button. */
  readonly onClose: (event: Event) => void;
};

/** A dialog that asks for a view's name. */
export type NameDialog = ViewControlsState["dialogs"]["saveAs"];

/** The dialog that asks before a view is deleted. */
export type RemoveDialog = NonNullable<ViewControlsState["dialogs"]["remove"]>;
