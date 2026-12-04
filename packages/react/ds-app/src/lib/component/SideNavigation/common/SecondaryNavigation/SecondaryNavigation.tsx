import { Icon } from "@canonical/react-ds-global";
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
 * At the small breakpoint and below the pane replaces the primary
 * navigation's content, as a page of its own, under a back button that
 * closes it (`onBack`).
 *
 * @implements ds:apps.subcomponent.side_navigation-secondary_navigation
 */
const SecondaryNavigation = ({
  title,
  root,
  childRows,
  LinkComponent = "a",
  currentUrl,
  backLabel = "Back",
  onBack,
  backRef,
  className,
  ...props
}: SecondaryNavigationProps): React.ReactElement => (
  <div
    className={[componentCssClassName, className].filter(Boolean).join(" ")}
    data-mobile-only={childRows != null || undefined}
    {...props}
  >
    <button className="back" type="button" onClick={onBack} ref={backRef}>
      <Icon icon="chevron-left" className="caret" />
      <span className="label">{backLabel}</span>
    </button>
    <hr className="divider child-divider" />
    <Header title={title} />
    <Content
      root={root}
      LinkComponent={LinkComponent}
      currentUrl={currentUrl}
      aria-label={title}
      childRows={childRows}
    />
  </div>
);

export default SecondaryNavigation;
