import type { ComponentProps, ComponentType, ReactNode } from "react";
import type { LinkComponentProps } from "../../types.js";
import type { CollapseToggleMessages } from "./common/CollapseToggle/types.js";

type OwnProps = {
  /** The logo mark, rendered at the start of the header. */
  brand?: ReactNode;
  /** Optional application name/wordmark shown beside the brand. Omitted when absent. */
  applicationName?: ReactNode;
  /**
   * The page the logo opens. When set, the logo (mark and application name)
   * renders as a link through `LinkComponent`; omitted, it is not a link.
   */
  logoUrl?: string;
  /**
   * The logo link's name when there is no `applicationName`, visually
   * hidden. Defaults to `"Home"`.
   */
  homeLabel?: string;
  /** Component used to render the logo link. Defaults to `"a"`. */
  LinkComponent?: ComponentType<LinkComponentProps> | "a";
  /** Whether the navigation is currently expanded. Passed to the collapse toggle. */
  expanded?: boolean;
  /** Handler invoked when the collapse toggle is activated. When omitted, the toggle is not rendered. */
  onToggle?: () => void;
  /** id of the navigation region the collapse toggle controls (`aria-controls`). */
  collapseControls?: string;
  /** The collapse toggle's text. Any message left out keeps its default. */
  collapseToggleMessages?: Partial<CollapseToggleMessages>;
  /**
   * The secondary pane's title. When set, the header holds it alone, in
   * place of the logo and the collapse toggle.
   */
  title?: ReactNode;
};

// The root is a `<header>` landmark, not a `<div>` — the previous
// `HTMLAttributes<HTMLDivElement>` named an element this component has never
// rendered.
export type HeaderProps = OwnProps &
  Omit<ComponentProps<"header">, keyof OwnProps>;
