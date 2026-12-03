import type { IconName } from "@canonical/ds-assets";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

type OwnProps = {
  /** Content: the label text, or a snippet rendering it. */
  children?: string | Snippet;
  /** Leading icon (start slot), by ds-assets icon name. */
  icon?: IconName;
  /** Trailing content (end slot): a badge, count, etc. */
  slot?: Snippet;
  /**
   * Tooltip text for the row, its description on hover and focus. The footer
   * sets it to the row's label while the rail is collapsed, when only the
   * icon shows. Omitted renders no tooltip markup.
   */
  tooltip?: string;
};

/**
 * `type` is excluded in addition to `OwnProps`: this is always a plain
 * action trigger, never a form submit/reset control. The native attributes
 * go to the `<button>`; `class` goes to the row's `<li>`.
 */
export type ItemButtonProps = OwnProps &
  Omit<SvelteHTMLElements["button"], keyof OwnProps | "type">;
