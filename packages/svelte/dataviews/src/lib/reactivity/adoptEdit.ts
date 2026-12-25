import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import { on } from "svelte/events";

/** What binds a control so that an edit made before scripts started is kept. */
type Adoption<TValue, TControl extends HTMLElement> = {
  /** The binding's getter: what the control shows. */
  readonly get: () => TValue;
  /** The binding's setter: the control holds another thing than it did. */
  readonly set: (value: TValue) => void;
  /** Makes the control known, and tells the machine of an edit it held. */
  readonly attach: Attachment<TControl>;
};

/**
 * Bind a control to the machine it edits. Each edit is told to the
 * machine with the control itself, since only the control says whether what
 * it holds reads at all.
 *
 * A binding, where a plain attribute would not, keeps what a reader did to a
 * control of a server's page before scripts started: it adopts what the
 * control holds then, and the machine is told once the page stands as the
 * server drew it.
 *
 * @param read - Reads what the state says the control shows.
 * @param tell - Tells the machine what the control holds, handed as a value
 * too: where its form is reset, the control may still hold what it did. The
 * last argument says so: a binding tells of a reset as it does of an edit,
 * even of one the application goes on to prevent.
 * @param tellEarly - Tells it of an edit made before scripts started, where
 * the machine waits for more than `tell` to apply one.
 * @returns The getter and setter of the control's binding, and its attachment.
 */
export default function adoptEdit<TValue, TControl extends HTMLElement>(
  read: () => TValue,
  tell: (control: TControl, value: TValue, isReset: boolean) => void,
  tellEarly: (control: TControl, value: TValue) => void = (control, value) =>
    tell(control, value, false),
): Adoption<TValue, TControl> {
  /** What the control held as scripts started, until the machine is told. */
  let adopted: { readonly value: TValue } | null = null;
  /** The control, once it is on the page. */
  let known: TControl | null = null;
  /** Whether an event of the control's own is under way: an edit is. */
  let isEditing = false;
  return {
    get: () => {
      // Read even while an edit is held: the control's binding follows only
      // what its first reading read, and would not hear of the state again.
      const standing = read();
      return adopted === null ? standing : adopted.value;
    },
    set: (value) => {
      if (known === null) adopted = { value };
      else tell(known, value, !isEditing);
    },
    attach: (control) => {
      known = control;
      if (adopted !== null) {
        const { value } = adopted;
        adopted = null;
        // Untracked: what the telling reads must not attach the control anew.
        untrack(() => tellEarly(control, value));
      }
      // The first hears of an event before the control's binding does, and
      // the second after.
      const stops = ["input", "change"].flatMap((type) => [
        on(control, type, () => (isEditing = true), { capture: true }),
        on(control, type, () => (isEditing = false)),
      ]);
      return () => {
        for (const stop of stops) stop();
        known = null;
      };
    },
  };
}
