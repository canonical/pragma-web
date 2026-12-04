import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";
import type { LinkSnippet } from "../../types.js";
import type { CollapseToggleMessages } from "./common/CollapseToggle/types.js";

type OwnProps = {
  /** The logo mark, rendered at the start of the header. */
  brand?: Snippet;
  /** Optional application name shown beside the brand. Omitted when absent. */
  applicationName?: string | Snippet;
  /**
   * The page the logo opens. When set, the logo (mark and application name)
   * renders as a link through `link`; omitted, it is not a link.
   */
  logoUrl?: string;
  /** Renders the logo link. Defaults to a plain `<a>`. */
  link?: LinkSnippet;
  /**
   * The logo link's name when there is no `applicationName`, visually
   * hidden. Defaults to `"Home"`.
   */
  homeLabel?: string;
  /** Whether the navigation is currently expanded. Passed to the collapse toggle. */
  expanded?: boolean;
  /** Called when the collapse toggle is activated. When omitted, the toggle is not rendered. */
  ontoggle?: () => void;
  /** id of the region the collapse toggle controls (`aria-controls`). */
  collapseControls?: string;
  /** The collapse toggle's text. Any message left out keeps its default. */
  collapseToggleMessages?: Partial<CollapseToggleMessages>;
  /**
   * The secondary pane's title. When set, the header holds it alone, in
   * place of the logo and the collapse toggle.
   */
  title?: string | Snippet;
};

export type HeaderProps = OwnProps &
  Omit<SvelteHTMLElements["header"], keyof OwnProps | "children">;
