import type React from "react";
import type { PrimaryNavigationProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds side-navigation-primary";

/**
 * SideNavigation.PrimaryNavigation — the main pane of the side navigation,
 * docked to the left of the screen. It holds the header, the navigation
 * content and the footer: the header stays at the top and the footer at the
 * bottom, while the content scrolls between them. Collapsed (`expanded`
 * false) it narrows to a 48px rail showing the header and footer only.
 *
 * @implements ds:apps.subcomponent.side_navigation-primary_navigation
 */
const PrimaryNavigation = ({
  expanded = true,
  children,
  className,
  ...props
}: PrimaryNavigationProps): React.ReactElement => (
  <div
    className={[componentCssClassName, className].filter(Boolean).join(" ")}
    data-expanded={expanded}
    {...props}
  >
    {children}
  </div>
);

export default PrimaryNavigation;
