import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";
import type { LinkSnippet, NavRoot } from "../../types.js";

type OwnProps = {
  /** Leaf rows for a mobile-only child page of a desktop disclosure. */
  childRows?: Snippet;
  /** The pane's title, also the name of its navigation landmark. */
  title: string;
  /** Root whose direct children render as the pane's groups. */
  root?: NavRoot;
  /** Renders the link of a navigable item. Defaults to a plain `<a>`. */
  link?: LinkSnippet;
  /** Live current location; resolves the active item. */
  currentUrl?: string;
  /**
   * The back button's text. The button shows at the small breakpoint and
   * below, where the pane replaces the primary navigation. Defaults to
   * `"Back"`.
   */
  backLabel?: string;
  /** Called when the back button is activated, to close the pane. */
  onback?: () => void;
  /** The back button, bound so focus can move onto it when the pane opens. */
  backElement?: HTMLButtonElement;
};

export type SecondaryNavigationProps = OwnProps &
  Omit<SvelteHTMLElements["div"], keyof OwnProps | "children">;
