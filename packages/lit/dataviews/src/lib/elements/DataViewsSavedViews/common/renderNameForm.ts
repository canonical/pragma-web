import { html, nothing, type TemplateResult } from "lit";
import renderValue from "../../../common/forms/renderValue.js";
import renderButton from "../../../common/templates/renderButton.js";
import type { NameDialog, ViewDialogProps } from "./types.js";

const componentCssClassName = "ds data-views-saved-views-name-form";

/**
 * The dialog asking for a new view's name, or a view's new name.
 *
 * The name is required, natively, and a name of only spaces does not match
 * its pattern: neither reaches the store. A name the collection refuses is
 * the input's own validity, which the element that draws the dialog sets
 * and reports, with the words beside the input. Cancel and Escape close the
 * dialog.
 *
 * @param props - The dialog, its words, and what an answer does. `nameLabel`
 * names the input, and `onRename` is told each edit.
 * @returns The dialog, under the id of the button that opens it.
 */
export default function renderNameForm({
  dialog: { id, title, submit, submitId, name, refusal },
  nameLabel,
  cancel,
  pending,
  onRename,
  onAnswer,
  onClose,
}: ViewDialogProps<NameDialog> & {
  readonly nameLabel: string;
  readonly onRename: (name: string) => void;
}): TemplateResult {
  const inputId = `${id}-name`;
  const errorId = `${id}-error`;
  return html`<dialog
    id=${id}
    class=${componentCssClassName}
    aria-label=${title}
    @close=${onClose}
  ><form
      aria-label=${title}
      @submit=${(event: Event) => {
        event.preventDefault();
        onAnswer();
      }}
    ><label for=${inputId} class="label">${nameLabel}</label
      ><div class="ds input text chrome"
        ><input
          id=${inputId}
          type="text"
          required
          pattern=".*\\S.*"
          aria-describedby=${refusal === null ? nothing : errorId}
          .value=${renderValue(name)}
          @input=${({ target }: Event) =>
            onRename((target as HTMLInputElement).value)}
      /></div
      >${
        refusal === null
          ? nothing
          : html`<p id=${errorId} class="error">${refusal}</p>`
      }${renderButton({
        importance: "primary",
        type: "submit",
        control: submitId,
        label: submit,
        disabled: pending,
        onClick: ({ currentTarget }) => {
          // The last refusal was about the last answer: ask again.
          (currentTarget as HTMLButtonElement).form
            ?.querySelector("input")
            ?.setCustomValidity("");
        },
      })}${renderButton({
        importance: "primary",
        label: cancel,
        commandFor: id,
        command: "close",
      })}</form
    ></dialog
  >`;
}
