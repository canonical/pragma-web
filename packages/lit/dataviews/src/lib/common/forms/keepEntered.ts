/** A form control whose value the reader changes. */
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Whether a control has the focus of the tree it is drawn in. */
const isFocused = (control: Control): boolean =>
  (control.getRootNode() as Document | ShadowRoot).activeElement === control;

/** What a control holds, where it is no longer what the markup gave it. */
const readEntered = (control: Control): (() => void) | undefined => {
  if (control instanceof HTMLSelectElement) {
    const chosen = [...control.options].map(({ selected }) => selected);
    return [...control.options].every(
      (option) => option.selected === option.defaultSelected,
    )
      ? undefined
      : () => {
          for (const [at, option] of [...control.options].entries()) {
            option.selected = chosen[at] ?? false;
          }
        };
  }
  const { value } = control;
  if (control instanceof HTMLInputElement) {
    const { checked } = control;
    if (control.type === "checkbox" || control.type === "radio") {
      return checked === control.defaultChecked
        ? undefined
        : () => {
            control.checked = checked;
          };
    }
    if (control.validity.badInput) {
      // A date or a number half typed reads as empty, and written back it
      // would be: an applied value would pass for one the reader cleared.
      return undefined;
    }
  }
  if (value === control.defaultValue) {
    return undefined;
  }
  const { selectionStart, selectionEnd, selectionDirection } = control;
  return () => {
    control.value = value;
    // Written, a text has its caret at the end. A number and a date have
    // none, and refuse one; and one set elsewhere can take the focus.
    if (selectionStart !== null && isFocused(control)) {
      control.setSelectionRange(
        selectionStart,
        selectionEnd,
        selectionDirection ?? undefined,
      );
    }
  };
};

/**
 * Keep what a reader entered in a server's form before scripts ran: a first
 * drawing writes each control's applied value over it. Every control that
 * no longer holds what its markup gave it is read, to be given it back; one
 * that holds a part of a value has nothing to give, and shows what applies.
 *
 * @param root - What holds the controls: one shadow root, and none inside it.
 * @param onLeft - Told of each control given its entry back that the reader
 * had left, since no `focusout` tells of it: after its `change`, and before
 * the next control's `input`.
 * @returns What gives each control still on the page its entry back and
 * tells of it as the browser tells of an edit, with `input` and `change`, the
 * one the reader is in last, with its caret where they had it; undefined where the reader entered nothing.
 * @note Impure: reads the controls now; the answer writes them and
 * dispatches events.
 */
export default function keepEntered(
  root: ParentNode | null,
  onLeft?: (control: Element) => void,
): (() => void) | undefined {
  const entered = [
    ...(root?.querySelectorAll<Control>("input, select, textarea") ?? []),
  ]
    .flatMap((control) => {
      const restore = readEntered(control);
      // Read now: a drawing may hand the focus back to a control that was left.
      return restore === undefined
        ? []
        : [{ control, restore, isLeft: !isFocused(control) }];
    })
    .sort((one, other) => Number(other.isLeft) - Number(one.isLeft));
  if (entered.length === 0) {
    return undefined;
  }
  return () => {
    for (const { control, restore, isLeft } of entered) {
      if (control.isConnected) {
        restore();
        control.dispatchEvent(
          new Event("input", { bubbles: true, composed: true }),
        );
        control.dispatchEvent(new Event("change", { bubbles: true }));
        if (isLeft) {
          onLeft?.(control);
        }
      }
    }
  };
}
