import { html, type TemplateResult } from "lit";
import renderButton from "../../../common/templates/renderButton.js";
import type { RemoveDialog, ViewDialogProps } from "./types.js";

const componentCssClassName = "ds data-views-saved-views-confirm";

/**
 * The dialog deleting a view opens first, asking the question that names
 * the view. Cancel comes first, so the focus starts on it and a stray Enter
 * deletes nothing. Cancel and Escape close the dialog.
 *
 * @param props - The dialog, its words, and what an answer does.
 * @returns The dialog, under the id of the button that opens it.
 */
export default function renderDeleteConfirm({
  dialog: { id, title, submit },
  cancel,
  pending,
  onAnswer,
  onClose,
}: ViewDialogProps<RemoveDialog>): TemplateResult {
  const messageId = `${id}-message`;
  return html`<dialog
    id=${id}
    class=${componentCssClassName}
    aria-labelledby=${messageId}
    @close=${onClose}
  ><p id=${messageId} class="message">${title}</p
    >${renderButton({
      importance: "primary",
      label: cancel,
      commandFor: id,
      command: "close",
    })}${renderButton({
      importance: "primary",
      className: "destructive",
      label: submit,
      disabled: pending,
      onClick: onAnswer,
    })}</dialog
  >`;
}
