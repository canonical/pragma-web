import type { IconName } from "@canonical/ds-assets";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

type OwnProps = {
  /** The row's label: text, or a snippet rendering it. */
  children?: string | Snippet;
  /** Leading icon (start slot), by ds-assets icon name. */
  icon?: IconName;
  /** Whether the row is interactive. */
  disabled?: boolean;
  /** Whether the secondary navigation pane this row opens is showing. */
  open?: boolean;
  /** Whether the current page is in this row's secondary navigation. */
  active?: boolean;
  /** id of the secondary navigation pane, referenced while it shows. */
  controls?: string;
  /** Called when the row is activated, to open or close its pane. */
  ontoggle?: () => void;
};

/** The native attributes go to the row's `<li>`. */
export type ItemSecondaryProps = OwnProps &
  Omit<SvelteHTMLElements["li"], keyof OwnProps>;
