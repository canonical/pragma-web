import type React from "react";
import { Content } from "../Content/index.js";
import { Header } from "../Header/index.js";
import type { SecondaryNavigationProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds side-navigation-secondary";

/**
 * SideNavigation.SecondaryNavigation — the optional pane beside the primary
 * navigation, showing a second level of navigation. It holds a header with
 * the pane's `title` and the navigation content, which scrolls when it
 * exceeds the available height. It has no footer and cannot be collapsed.
 * Its `<nav>` landmark is named by the title, distinct from the primary
 * navigation's. Its items are links and labels only: no icons and no
 * expandables.
 *
 * @implements ds:apps.subcomponent.side_navigation-secondary_navigation
 */
const SecondaryNavigation = ({
  title,
  root,
  LinkComponent = "a",
  currentUrl,
  className,
  ...props
}: SecondaryNavigationProps): React.ReactElement => (
  <div
    className={[componentCssClassName, className].filter(Boolean).join(" ")}
    {...props}
  >
    <Header title={title} />
    <Content
      root={root}
      LinkComponent={LinkComponent}
      currentUrl={currentUrl}
      aria-label={title}
    />
  </div>
);

export default SecondaryNavigation;
