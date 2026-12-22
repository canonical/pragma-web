import type { SvelteHTMLElements } from "svelte/elements";
import type { LinkSnippet, NavRoot } from "../../types.js";
import type { ContextSwitcherProps } from "../ContextSwitcher/types.js";
import type { DrillDown } from "../Item/common/Expandable/types.js";

type OwnProps = {
  ondrilldown?: (page: DrillDown) => boolean;
  childRows?: DrillDown["rows"];
  /** Root whose direct children render as groups — see NavRoot. */
  root?: NavRoot;
  /** The context switcher, rendered before the `<nav>` landmark. Omitted renders none. */
  contextSwitcher?: ContextSwitcherProps;
  /** Renders the link of a navigable item. Defaults to a plain `<a>`. */
  link?: LinkSnippet;
  /** Live current location; resolves and keeps the active item in sync. */
  currentUrl?: string;
  /** The `<nav>` landmark's name. */
  "aria-label"?: string;
  /** Key of the entry whose secondary navigation pane is showing. */
  secondaryKey?: string;
  /** id of the secondary navigation pane, for its opener's `aria-controls`. */
  secondaryId?: string;
  /** Called with an entry's key when its secondary navigation opener is activated. */
  onsecondarytoggle?: (key: string) => void;
};

/** The native attributes go to the region's root `<div>`; `aria-label` to the `<nav>`. */
export type ContentProps = OwnProps &
  Omit<SvelteHTMLElements["div"], keyof OwnProps | "children">;
