import type { SvelteHTMLElements } from "svelte/elements";
import type { LinkSnippet, NavRoot } from "../../../../types.js";
import type { DrillDown } from "../../../Item/common/Expandable/types.js";

type OwnProps = {
  ondrilldown?: (page: DrillDown) => boolean;
  /** Root whose direct children (level-1 groups) are rendered. */
  root: NavRoot;
  /** Live current location; resolves and keeps the active item in sync. */
  currentUrl?: string;
  /** Renders the link of a navigable item. Defaults to a plain `<a>`. */
  link?: LinkSnippet;
  /** Key of the entry whose secondary navigation pane is showing. */
  secondaryKey?: string;
  /** id of the secondary navigation pane, for its opener's `aria-controls`. */
  secondaryId?: string;
  /** Called with an entry's key when its secondary navigation opener is activated. */
  onsecondarytoggle?: (key: string) => void;
};

export type NavTreeProps = OwnProps &
  Omit<SvelteHTMLElements["div"], keyof OwnProps | "children">;
