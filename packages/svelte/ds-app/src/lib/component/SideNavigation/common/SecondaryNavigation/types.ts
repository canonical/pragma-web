import type { SvelteHTMLElements } from "svelte/elements";
import type { LinkSnippet, NavRoot } from "../../types.js";

type OwnProps = {
  /** The pane's title, also the name of its navigation landmark. */
  title: string;
  /** Root whose direct children render as the pane's groups. */
  root: NavRoot;
  /** Renders the link of a navigable item. Defaults to a plain `<a>`. */
  link?: LinkSnippet;
  /** Live current location; resolves the active item. */
  currentUrl?: string;
};

export type SecondaryNavigationProps = OwnProps &
  Omit<SvelteHTMLElements["div"], keyof OwnProps | "children">;
