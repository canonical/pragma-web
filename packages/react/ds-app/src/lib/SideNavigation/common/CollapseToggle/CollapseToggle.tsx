import {
  CollapseSideNavIcon,
  ExpandSideNavIcon,
  TooltipEngine,
} from "@canonical/react-ds-global";
import type React from "react";
import { DEFAULT_MESSAGES } from "./constants.js";
import type { CollapseToggleProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds collapse-toggle";

// 1s hover before the tooltip shows (design-ratified value pending final
// confirmation with design).
const TOOLTIP_ACTIVATE_DELAY_MS = 1000;

// The bare trigger render — the module-level constant TooltipEngine wraps,
// stable so the element type never changes across expanded state (remounts
// would lose focus/hover mid-toggle).
const CollapseToggleTrigger = ({
  className,
  expanded = true,
  messages: messagesProp,
  "aria-label": ariaLabel,
  ...props
}: CollapseToggleProps): React.ReactElement => {
  const messages = { ...DEFAULT_MESSAGES, ...messagesProp };

  return (
    <button
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      aria-expanded={expanded}
      aria-label={
        ariaLabel ??
        (expanded ? messages.collapseNavigation() : messages.expandNavigation())
      }
      {...props}
      type="button"
    >
      {/* Desktop: an icon. Below the small
          breakpoint (<620px), a text label reading
          "Menu"/"Close menu" replaces it — CSS-toggled siblings (see
          styles.css), no media-query read in JS, so it stays SSR-identical. */}
      {expanded ? <CollapseSideNavIcon /> : <ExpandSideNavIcon />}
      <span>{expanded ? messages.closeMenu() : messages.openMenu()}</span>
    </button>
  );
};

/**
 * SideNavigation.CollapseToggle — icon-only button that expands or collapses
 * the navigation rail. Carries the disclosure ARIA contract: `aria-expanded`
 * reflects the current state and `aria-controls` should point at the id of the
 * navigation region it toggles. Hovering for 1s shows a tooltip naming the
 * action ("Collapse"/"Expand"); the `<button>`'s own
 * `aria-label` carries the fuller "Collapse/Expand navigation" text.
 *
 * Rendered through `TooltipEngine` (not `withTooltip`) so the tooltip's
 * message follows the `expanded` prop as a live prop: one stable element
 * type across state changes, so the button — and with it keyboard focus
 * and hover state — survives every toggle instead of remounting.
 *
 * @implements ds:apps.subcomponent.side_navigation-collapse_toggle
 */
const CollapseToggle = ({
  expanded = true,
  messages,
  ...props
}: CollapseToggleProps): React.ReactElement => {
  const { collapse, expand } = { ...DEFAULT_MESSAGES, ...messages };

  return (
    <TooltipEngine
      Message={expanded ? collapse() : expand()}
      activateDelay={TOOLTIP_ACTIVATE_DELAY_MS}
    >
      <CollapseToggleTrigger
        expanded={expanded}
        messages={messages}
        {...props}
      />
    </TooltipEngine>
  );
};

export default CollapseToggle;
