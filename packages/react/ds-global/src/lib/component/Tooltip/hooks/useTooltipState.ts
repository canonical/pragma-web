import { useCallback, useEffect, useRef, useState } from "react";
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
 *
 * @param activateDelay Delay in milliseconds before opening. Defaults to 400.
 * @param deactivateDelay Delay in milliseconds before closing. Defaults to 400.
 * @param onShow Called when the tooltip opens.
 * @param onHide Called when the tooltip closes.
 */
const useTooltipState = ({
  activateDelay = 400,
  deactivateDelay = 400,
  onShow,
  onHide,
}: UseTooltipStateProps): UseTooltipStateResult => {
  const [isOpen, setIsOpen] = useState(false);
  const [skipTransition, setSkipTransition] = useState(false);
  const isOpenRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const callbacks = useRef({ onShow, onHide });
  callbacks.current = { onShow, onHide };

  const clearTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = undefined;
  }, []);

  const setOpen = useCallback((next: boolean) => {
    if (isOpenRef.current === next) return;
    isOpenRef.current = next;
    setIsOpen(next);
    if (next) callbacks.current.onShow?.();
    else callbacks.current.onHide?.();
  }, []);

  const entry = useRef<OpenTooltip>({ dismiss: () => {} });
  entry.current.dismiss = () => {
    clearTimer();
    setSkipTransition(true);
    setOpen(false);
  };

  const show = useCallback(() => {
    clearTimer();
    if (openTooltip && openTooltip !== entry.current) openTooltip.dismiss();
    openTooltip = entry.current;
    setSkipTransition(false);
    setOpen(true);
  }, [clearTimer, setOpen]);

  const hide = useCallback(() => {
    clearTimer();
    if (openTooltip === entry.current) openTooltip = null;
    setOpen(false);
  }, [clearTimer, setOpen]);

  const scheduleShow = useCallback(() => {
    clearTimer();
    if (isOpenRef.current) return;
    if (openTooltip && openTooltip !== entry.current) {
      show();
      return;
    }
    timer.current = setTimeout(show, activateDelay);
  }, [activateDelay, clearTimer, show]);

  const scheduleHide = useCallback(() => {
    clearTimer();
    if (!isOpenRef.current) return;
    timer.current = setTimeout(hide, deactivateDelay);
  }, [deactivateDelay, clearTimer, hide]);

  useEffect(() => {
    const current = entry.current;
    return () => {
      clearTimer();
      if (openTooltip === current) openTooltip = null;
    };
  }, [clearTimer]);

  return { isOpen, skipTransition, scheduleShow, scheduleHide, hide };
};

export default useTooltipState;
