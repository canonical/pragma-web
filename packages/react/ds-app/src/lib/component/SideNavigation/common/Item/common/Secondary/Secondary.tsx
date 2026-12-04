import { Icon } from "@canonical/react-ds-global";
import type React from "react";
import type { SecondaryProps } from "./types.js";
import "../../styles.css";
import "./styles.css";

const componentCssClassName = "ds side-navigation-item";

/**
 * SideNavigation.Item's secondary variant (`data-variant="secondary"`) — a
 * primary navigation row that shows its
 * children in the secondary navigation pane instead of linking or
 * expanding inline. A disclosure `<button>`: `aria-expanded` reflects
 * whether its pane is showing, and `aria-controls` points at the pane
 * while it does. The end slot is a right-pointing chevron. `active` marks
 * the row whose pane holds the current page.
 *
 * @implements ds:apps.subcomponent.side_navigation-item
 */
const Secondary = ({
  children,
  icon,
  disabled = false,
  open = false,
  active = false,
  controls,
  onToggle,
  className,
  ...props
}: SecondaryProps): React.ReactElement => (
  <li
    className={[componentCssClassName, className].filter(Boolean).join(" ")}
    data-variant="secondary"
    data-active={active || undefined}
    data-disabled={disabled || undefined}
    {...props}
  >
    <button
      className="row"
      type="button"
      disabled={disabled}
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      onClick={onToggle}
    >
      {icon ? (
        <span className="start">
          <Icon width={16} height={16} icon={icon} />
        </span>
      ) : null}
      {/* `title` — native tooltip fallback for truncated text. */}
      <span
        className="label"
        title={typeof children === "string" ? children : undefined}
      >
        {children}
      </span>
      <Icon icon="chevron-right" className="end caret" />
    </button>
  </li>
);

export default Secondary;
