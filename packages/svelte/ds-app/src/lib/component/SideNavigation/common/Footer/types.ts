import type { SvelteHTMLElements } from "svelte/elements";
import type { FooterRoot, LinkSnippet } from "../../types.js";
import type { DrillDown } from "../Item/common/Expandable/types.js";

type OwnProps = {
  ondrilldown?: (page: DrillDown) => boolean;
  /** The footer's items — the footer's only data surface. See FooterRoot. */
  root?: FooterRoot;
  /** Renders the link of a navigable item. Defaults to a plain `<a>`. */
  link?: LinkSnippet;
  /** Live current location; resolves the active row and seeds expandables. */
  currentUrl?: string;
  /**
   * Whether the rail is expanded. Collapsed, each top-level leaf row carries
   * its label as a tooltip. Defaults to `true`.
   */
  expanded?: boolean;
};

export type FooterProps = OwnProps &
  Omit<SvelteHTMLElements["footer"], keyof OwnProps | "children">;
