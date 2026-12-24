import type { Snippet } from "svelte";
import type { NativeProps } from "../../types.js";

/**
 * Props of the chips' list; the rest reach its `ul`. Exactly one of `label`
 * and `aria-labelledby` names the list.
 */
export type QueryChipsProps = {
  /** The query chips, one list item each. */
  children: Snippet;
} & (
  | {
      /** The accessible name of the set. */
      label: string;
      "aria-labelledby"?: never;
    }
  | {
      label?: never;
      /** The id of an element whose text names the set. */
      "aria-labelledby": string;
    }
) &
  NativeProps<"ul", "label" | "role" | "aria-label" | "aria-labelledby">;
