import type { UseTooltipStateProps, UseTooltipStateResult } from "../types.js";

interface OpenTooltip {
  dismiss: () => void;
}

/**
 * The tooltip that is currently open, shared by every tooltip on the page.
 * Only one is open at a time: opening another dismisses this one at once.
 */
let openTooltip: OpenTooltip | null = null;

/**
 * Manages the open state of one hover/focus tooltip.
 *
 * Opening and closing are delayed, and a close scheduled before the open
 * delay elapses cancels the open. While another tooltip is open, a new one
 * opens immediately and the previous one closes without its exit transition,
 * so moving the pointer from one trigger to the next feels continuous.
 * @param getProps Reads the delays (400ms each by default) and the `onshow`
 * and `onhide` callbacks; read on every call, so they stay current.
 * @returns The open state, whether the last close skipped its transition,
 * and functions to schedule an open or a close, or to close at once.
 * @note Impure: creates state and an effect; call during component
 * initialisation.
 */
export default function useTooltipState(
  getProps: () => UseTooltipStateProps,
): UseTooltipStateResult {
  let isOpen = $state(false);
  let skipTransition = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const clearTimer = () => {
    clearTimeout(timer);
    timer = undefined;
  };

  // Opening and closing only ever change the state: an open tooltip is never
  // shown again, and a closed one never hidden.
  const setOpen = (next: boolean) => {
    isOpen = next;
    if (next) getProps().onshow?.();
    else getProps().onhide?.();
  };

  const entry: OpenTooltip = {
    dismiss: () => {
      clearTimer();
      skipTransition = true;
      setOpen(false);
    },
  };

  const show = () => {
    clearTimer();
    if (openTooltip && openTooltip !== entry) openTooltip.dismiss();
    openTooltip = entry;
    skipTransition = false;
    setOpen(true);
  };

  // Only an open tooltip hides, and the open tooltip is the shared one.
  const hide = () => {
    clearTimer();
    openTooltip = null;
    setOpen(false);
  };

  const scheduleShow = () => {
    clearTimer();
    if (isOpen) return;
    if (openTooltip && openTooltip !== entry) {
      show();
      return;
    }
    timer = setTimeout(show, getProps().activateDelay ?? 400);
  };

  const scheduleHide = () => {
    clearTimer();
    if (!isOpen) return;
    timer = setTimeout(hide, getProps().deactivateDelay ?? 400);
  };

  // Clears a pending toggle and releases the shared slot when the owning
  // component is destroyed. Tracks nothing, so it runs once.
  $effect(() => () => {
    clearTimer();
    if (openTooltip === entry) openTooltip = null;
  });

  return {
    get isOpen() {
      return isOpen;
    },
    get skipTransition() {
      return skipTransition;
    },
    scheduleShow,
    scheduleHide,
    hide,
  };
}
