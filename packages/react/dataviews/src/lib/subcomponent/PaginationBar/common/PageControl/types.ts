import type { Icon, LinkComponent } from "@canonical/react-ds-global";
import type { ComponentProps } from "react";

type OwnProps = {
  /** The page it leads to, named for the reader ("Next page"). */
  readonly label: string;
  /** The design system's icon that draws the direction. */
  readonly icon: ComponentProps<typeof Icon>["icon"];
  /** The control's own class, which places it in the bar. */
  readonly className: string;
  /**
   * The destination as the adapter's href, or null where the adapter
   * spells none and so no link could lead anywhere.
   */
  readonly destination: string | null;
  /** Whether the page can be reached at all from here. */
  readonly reachable: boolean;
  /** Move the window there, as the enhancement does in place of navigating. */
  readonly onNavigate: () => void;
  /** The consumer's router link, or the intrinsic anchor. */
  readonly LinkComponent: LinkComponent;
};

/**
 * Props of one page control of the bar: its own, and the native props both
 * its roots take, the link and the button. It owns where each leads, what
 * a press does and its name. A router link takes only the shared link
 * contract.
 */
export type PageControlProps = OwnProps &
  Omit<
    ComponentProps<"a"> & ComponentProps<"button">,
    | keyof OwnProps
    | "children"
    | "href"
    | "onClick"
    | "disabled"
    | "type"
    | "aria-label"
    | "aria-labelledby"
  >;
