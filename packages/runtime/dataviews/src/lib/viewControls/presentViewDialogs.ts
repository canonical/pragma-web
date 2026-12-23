import type { DataViewsMessages } from "../messages/index.js";
import type { SavedView } from "../views/index.js";
import spellSubmitId from "./spellSubmitId.js";
import type {
  OpenViewDialog,
  ViewControlsState,
  ViewDialogId,
  ViewNameDialog,
} from "./types.js";

/**
 * The saved views' dialogs: the one naming a new view, and with a view open
 * the ones that rename it and that ask before it is deleted.
 *
 * @param current - The view that is open, or null.
 * @param standing - The dialog that stands open, or null.
 * @param messages - The root's words.
 * @returns The dialogs.
 */
export default function presentViewDialogs(
  current: SavedView | null,
  standing: OpenViewDialog | null,
  messages: DataViewsMessages,
): ViewControlsState["dialogs"] {
  /** A name dialog, with what was typed in it while it stands open. */
  const presentName = (
    id: ViewDialogId,
    title: string,
    submit: string,
    initial: string,
  ): ViewNameDialog => {
    const own = standing?.id === id ? standing : null;
    return {
      id,
      title,
      submit,
      submitId: spellSubmitId(id),
      open: own !== null,
      name: own?.typed ?? initial,
      refusal: own?.refusal ?? null,
    };
  };
  return {
    saveAs: presentName(
      "save-as",
      messages.saveAsForm,
      messages.submitSaveAs,
      "",
    ),
    rename:
      current === null
        ? null
        : presentName(
            "rename",
            messages.renameForm(current.name),
            messages.submitRename,
            current.name,
          ),
    remove:
      current === null
        ? null
        : {
            id: "remove",
            title: messages.deleteForm(current.name),
            submit: messages.submitDelete,
            open: standing?.id === "remove",
          },
  };
}
