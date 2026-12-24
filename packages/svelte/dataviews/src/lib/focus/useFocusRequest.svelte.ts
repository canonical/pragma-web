import type { FocusTarget } from "@canonical/dataviews-core/bindings";
import { moveFocus } from "@canonical/dataviews-core/focus";
import { untrack } from "svelte";

/**
 * Move focus where a machine asks, once the state that asks is drawn, and
 * tell the machine so, whether or not focus moved.
 *
 * @param getPart - Reads the element the machine's controls are drawn in.
 * @param held - The machine and its state, as `useMachine` holds them.
 * @param options - `onlyIfLost` moves focus only where a control that left
 * took it along.
 */
export default function useFocusRequest(
  getPart: () => Element | undefined,
  held: {
    readonly state: { readonly focus: FocusTarget | null };
    readonly machine: { readonly focused: () => void };
  },
  options: { readonly onlyIfLost?: boolean } = {},
): void {
  // Moves focus to the control the machine names, each time it names one. It
  // runs after the drawing that shows the state asking for it, since the
  // control may only then be on the page; `focused` then withdraws the
  // request, so it is answered once.
  $effect(() => {
    const target = held.state.focus;
    if (target === null) return;
    const part = getPart();
    const { focused } = held.machine;
    untrack(() => {
      if (part !== undefined) moveFocus(part, target, options);
      focused();
    });
  });
}
