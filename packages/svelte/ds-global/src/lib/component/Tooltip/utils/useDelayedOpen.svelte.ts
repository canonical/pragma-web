import { untrack } from "svelte";
import type { ChainingManager } from "./ChainingManager.js";

/**
 * Manage a tooltip's delayed open state, supporting a short-lived "chaining" mode
 * where successive tooltips open without delay.
 *
 * The returned getters reflect the delayed open state and whether to skip the
 * exit transition. Visible tooltips register with the shared manager until they
 * close or are destroyed.
 *
 * @param getOpen - Reactive getter indicating the raw (immediate) open intent.
 * @param getActivateDelay - Reactive getter providing the delay before showing.
 * @param getDeactivateDelay - Reactive getter providing the delay before hiding.
 * @param chainingManager - Shared manager tracking whether chaining is active.
 * @param getOnshow - Reactive getter for the callback when the tooltip opens.
 * @param getOnhide - Reactive getter for the callback when the tooltip closes.
 * @returns Getters for the delayed open and exit transition states, and an immediate close action.
 */
export function useDelayedOpen(
  getOpen: () => boolean,
  getActivateDelay: () => number,
  getDeactivateDelay: () => number,
  chainingManager: ChainingManager,
  getOnshow: () => (() => void) | undefined,
  getOnhide: () => (() => void) | undefined,
) {
  let delayedOpen = $state(getOpen());
  let skipExitTransition = $state(false);
  let closeDelayTimeout: ReturnType<typeof setTimeout> | undefined;

  const closeImmediately = () => {
    clearTimeout(closeDelayTimeout);
    if (!delayedOpen) return;
    skipExitTransition = true;
    delayedOpen = false;
    getOnhide()?.();
  };

  const chainingParticipant = { onOwnershipStolen: closeImmediately };

  // Update the delayed open state immediately when chaining; otherwise, apply the open and close delays
  $effect(() => {
    if (getOpen()) {
      if (chainingManager.chaining) {
        // If chaining, open immediately without delay
        if (!delayedOpen) {
          delayedOpen = true;
          getOnshow()?.();
        }
        return;
      }

      const openDelayTimeout = setTimeout(() => {
        delayedOpen = true;
        getOnshow()?.();
        // Do not rerun if delay changes, apply the new delay only to the next open change
      }, untrack(getActivateDelay));
      return () => clearTimeout(openDelayTimeout);
    }

    if (untrack(() => delayedOpen)) {
      closeDelayTimeout = setTimeout(() => {
        delayedOpen = false;
        getOnhide()?.();
      }, untrack(getDeactivateDelay));
      return () => clearTimeout(closeDelayTimeout);
    }
  });

  // Subscribe to chaining when component becomes open to achieve immediate opening of other subscribed components
  $effect(() => {
    if (delayedOpen) {
      skipExitTransition = false;
      return chainingManager.acquire(chainingParticipant);
    }
  });

  return {
    getDelayedOpen: () => delayedOpen,
    getSkipExitTransition: () => skipExitTransition,
    closeImmediately,
  };
}
