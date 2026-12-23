/** Hook domain types for the SavedViews part. */

import type { RefObject } from "react";

/** What `useDialogClosing` takes: whether the dialog stands open. */
export type UseDialogClosingProps = readonly [open: boolean];

/** What `useDialogClosing` returns: the ref of the dialog. */
export type UseDialogClosingResult = RefObject<HTMLDialogElement | null>;
