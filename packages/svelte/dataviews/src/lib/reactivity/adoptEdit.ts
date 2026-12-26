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
 * A binding tells of its form's reset as it does of an edit, even of one the
 * application goes on to prevent. The machine is told of an edit alone:
 * `followReset` is what follows a reset.
 *
 * @param read - Reads what the state says the control shows.
 * @param tell - Tells the machine what the control holds, handed as a value
 * too.
 * @param tellEarly - Tells it of an edit made before scripts started, where
 * the machine waits for more than `tell` to apply one.
 * @returns The getter and setter of the control's binding, and its attachment.
 */
export default function adoptEdit<TValue, TControl extends HTMLElement>(
  read: () => TValue,
  tell: (control: TControl, value: TValue) => void,
  tellEarly: (control: TControl, value: TValue) => void = tell,
): Adoption<TValue, TControl> {
  /** What the control held as scripts started, until the machine is told. */
  let adopted: { readonly value: TValue } | null = null;
  /** The control, once it is on the page. */
  let known: TControl | null = null;
  /** The last event of the control's own: an edit, as long as it runs. */
  let edited: Event | null = null;
  return {
    get: () => {
      // Read even while an edit is held: the control's binding follows only
      // what its first reading read, and would not hear of the state again.
      const standing = read();
      return adopted === null ? standing : adopted.value;
    },
    set: (value) => {
      if (known === null) adopted = { value };
      else if (edited !== null && edited.eventPhase !== Event.NONE) {
        tell(known, value);
      }
    },
    attach: (control) => {
      known = control;
      if (adopted !== null) {
        const { value } = adopted;
        adopted = null;
        // Untracked: what the telling reads must not attach the control anew.
        untrack(() => tellEarly(control, value));
      }
      // Heard before the control's binding tells of it, wherever that listens.
      const stops = ["input", "change"].map((type) =>
        on(control, type, (event) => (edited = event), { capture: true }),
      );
      return () => {
        for (const stop of stops) stop();
        known = null;
      };
    },
  };
}
