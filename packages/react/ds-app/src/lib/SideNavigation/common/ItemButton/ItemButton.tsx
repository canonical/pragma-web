import { Icon, TooltipEngine } from "@canonical/react-ds-global";
import type React from "react";
import { ROW_TOOLTIP_ACTIVATE_DELAY_MS } from "../../constants.js";
import type { ItemButtonProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds side-navigation-item-button";

/**
 * SideNavigation.ItemButton — a navigation row that performs an action
 * instead of navigating (e.g. "Log out", "Create context"). Buttons are a
 * Footer-only row kind: the content tree accepts links and plain labels,
 * so an `ItemButton` belongs in a `SideNavigation.Footer` — rendered from
 * a `control: "button"` footer item or composed via the Footer's
 * `children`. Content is composed via `children`,
 * matching `Button`'s own convention. `tooltip` wraps the row in a tooltip
 * shown on hover and focus.
 *
 * @implements ds:apps.subcomponent.side_navigation-item_button
 */
const ItemButton = ({
  children,
  icon,
  slot,
  tooltip,
  className,
  ...props
}: ItemButtonProps): React.ReactElement => {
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

export default ItemButton;
