import { Icon, TooltipEngine } from "@canonical/react-ds-global";
import type React from "react";
import { ROW_TOOLTIP_ACTIVATE_DELAY_MS } from "../../constants.js";
import type { ItemProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds side-navigation-item";

/**
 * SideNavigation.Item — the default renderer for a single navigation item.
 *
 * A flat leaf row, NOT recursive — an entry with children is a
 * the Item's `Expandable` variant instead. The row is
 * `[icon] [label] [end]`: the leading icon is optional, and the end slot is
 * the optional `slot` (a badge, count, …), or nothing. An item with a `url`
 * renders as a link via `LinkComponent` (default `"a"`); otherwise a
 * non-navigable label. Content is composed via `children`, matching
 * `Button`'s own convention — pass anything, not only text. `tooltip`
 * wraps the row in a tooltip shown on hover and focus.
 *
 * @implements ds:apps.subcomponent.side_navigation-item
 */
const Item = ({
  url,
  children,
  icon,
  slot,
  disabled = false,
  active = false,
  LinkComponent = "a",
  tooltip,
  className,
  ...props
}: ItemProps): React.ReactElement => {
  const Link = LinkComponent;

  const content = (
    <>
      {icon ? (
        <span className="start">
          <Icon width={16} height={16} icon={icon} />
        </span>
      ) : null}
      {/* `title` — native-tooltip fallback for the truncated label,
          not the custom 800ms-delay one. Only meaningful when `children` is
          plain text. */}
      <span
        className="label"
        title={typeof children === "string" ? children : undefined}
      >
        {children}
      </span>
      {slot ? <span className="end slot">{slot}</span> : null}
    </>
  );

  const row = url ? (
    <Link
      className="row"
      href={disabled ? undefined : url}
      aria-current={active ? "page" : undefined}
    >
      {content}
    </Link>
  ) : (
    <span className="row" aria-current={active ? "page" : undefined}>
      {content}
    </span>
  );

  return (
    <li
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      data-disabled={disabled || undefined}
      data-active={active || undefined}
      {...props}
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

export default Item;
