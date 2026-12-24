import { Button } from "@canonical/react-ds-global";
import { TextInput } from "@canonical/react-ds-global-form";
import {
  type FormEvent,
  type ReactElement,
  useId,
  useLayoutEffect,
  useRef,
} from "react";
import { useDialogClosing } from "../../hooks/index.js";
import type { NameFormProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsSavedViews/common/NameForm/styles.css";

const componentCssClassName = "ds data-views-saved-views-name-form";

/**
 * The dialog asking for a new view's name, or a view's new name.
 *
 * The name is required, natively, and a name of only spaces does not match
 * its pattern: neither reaches the store. A name the collection refuses —
 * another view's — is set as the input's own validity, so the browser
 * reports it as it reports any constraint. The input takes the focus as the
 * dialog opens, and takes it back when a name is refused. Cancel and Escape
 * close the dialog, and so does `open`.
 *
 * @note Impure: sets and reports the input's validity, and moves the focus
 * to it when a name is refused.
 *
 * @implements ds:apps.subcomponent.data_views-saved_views-name_form
 */
export default function NameForm({
  label,
  submit,
  submitId,
  nameLabel,
  cancel,
  name,
  refusal,
  open,
  pending,
  onRename,
  onAnswer,
  id,
  className,
  ...props
}: NameFormProps): ReactElement {
  const dialog = useDialogClosing(open);
  const input = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const dialogId = id ?? baseId;
  const labelId = `${baseId}-label`;
  const errorId = `${baseId}-error`;

  useLayoutEffect(() => {
    input.current?.setCustomValidity(refusal ?? "");
    if (refusal === null) return;
    // Reporting takes the focus in every engine that shows a bubble; the
    // focus call is for the ones that do not.
    input.current?.reportValidity();
    input.current?.focus();
  }, [refusal]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    onAnswer();
  };

  return (
    <dialog
      {...props}
      ref={dialog}
      id={dialogId}
      aria-label={label}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <form aria-label={label} onSubmit={handleSubmit}>
        {/* The input's `id` lands on its wrapper, so no `for` can reach it. */}
        <span id={labelId} className="label">
          {nameLabel}
        </span>
        <TextInput
          ref={input}
          value={name}
          required
          pattern=".*\S.*"
          onChange={(event) => {
            onRename(event.target.value);
          }}
          aria-labelledby={labelId}
          aria-describedby={refusal === null ? undefined : errorId}
        />
        {refusal === null ? null : (
          <p id={errorId} className="error">
            {refusal}
          </p>
        )}
        <Button
          type="submit"
          data-control={submitId}
          importance="primary"
          disabled={pending}
          onClick={() => {
            // The last refusal was about the last answer: ask again.
            input.current?.setCustomValidity("");
          }}
        >
          {submit}
        </Button>
        <Button type="button" commandfor={dialogId} command="close">
          {cancel}
        </Button>
      </form>
    </dialog>
  );
}
