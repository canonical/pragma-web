import { Icon, TooltipEngine } from "@canonical/react-ds-global";
import type React from "react";
import { ROW_TOOLTIP_ACTIVATE_DELAY_MS } from "../../../../constants.js";
import type { ButtonProps } from "./types.js";
import "../../styles.css";

const componentCssClassName = "ds side-navigation-item";

/**
 * SideNavigation.Item's button variant (`data-variant="button"`) — a row
 * that performs an action instead of navigating (e.g. "Log out"). A
 * Footer-only row kind: the content tree accepts links and plain labels,
 * so this variant belongs in a `SideNavigation.Footer`, rendered from a
 * `control: "button"` footer item. Content is composed via `children`.
 * `tooltip` wraps the row in a tooltip shown on hover and focus.
 *
 * @implements ds:apps.subcomponent.side_navigation-item
 */
const Button = ({
  children,
  icon,
  slot,
  tooltip,
  className,
  ...props
}: ButtonProps): React.ReactElement => {
  const row = (
    <button className="row" {...props} type="button">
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
      {slot ? <span className="end slot">{slot}</span> : null}
    </button>
  );

  return (
    <li
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      data-variant="button"
      data-disabled={props.disabled || undefined}
    >
      {tooltip != null ? (
        <TooltipEngine
          Message={tooltip}
          activateDelay={ROW_TOOLTIP_ACTIVATE_DELAY_MS}
          preferredDirections={["inline-end"]}
        >
          {row}
        </TooltipEngine>
      ) : (
        row
      )}
    </li>
  );
};

export default Button;
