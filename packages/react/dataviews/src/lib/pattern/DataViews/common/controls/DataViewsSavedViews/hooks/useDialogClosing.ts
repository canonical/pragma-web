import { useLayoutEffect, useRef } from "react";
import type { UseDialogClosingProps, UseDialogClosingResult } from "./types.js";

/**
 * Close a dialog once it should no longer stand open. Its button opens it,
 * natively, and the platform closes it on Escape: this is for the rest.
 *
 * @note Impure: closes the dialog in a layout effect.
 */
export default function useDialogClosing(
  ...[open]: UseDialogClosingProps
): UseDialogClosingResult {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    // Nothing on a dialog that is closed already.
    if (!open) dialog.current?.close();
  }, [open]);
  return dialog;
}
