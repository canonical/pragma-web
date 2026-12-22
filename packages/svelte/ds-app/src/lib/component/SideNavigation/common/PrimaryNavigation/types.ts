import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

type OwnProps = {
  /** Whether the pane is expanded. Collapsed, it narrows to the rail. */
  expanded?: boolean;
  /** The pane's header, content and footer, in that order. */
  children?: Snippet;
};

export type PrimaryNavigationProps = OwnProps &
  Omit<SvelteHTMLElements["div"], keyof OwnProps>;
