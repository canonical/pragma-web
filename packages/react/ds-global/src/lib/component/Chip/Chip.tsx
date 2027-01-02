import type React from "react";
import { Icon } from "../Icon/index.js";
import type { ChipProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds chip";

/**
 * A chip is a compact, interactive component used to represent an attribute,
 * entity, while facilitating secondary actions. Chips elevate specific
 * information in the visual hierarchy, such as categories or selected tags,
 * allowing users to trigger contextual behaviors like filtering, triggering a
 * Popover, selection, or dismissal. Unlike the Tag, chips are always
 * actionable. Chips should complement, rather than replace, the primary page
 * actions.
 *
 * A chip has exactly one action, and it decides which of two ways the chip is
 * used:
 *
 * - **Action chip**: pass `onClick`. The whole chip is a `<button>` and takes
 *   focus, for example to apply a filter or open a popover.
 * - **Dismissible chip**: pass `onDismiss` instead. The chip is a `<span>` and
 *   only its dismiss control takes focus, for example to remove an applied
 *   filter. Native props for that control, such as `disabled` or a custom
 *   `aria-label`, go through `dismissProps`.
 *
 * The full `lead: value` text is exposed as a native tooltip, so a truncated
 * value stays readable.
 *
 * `import { Chip } from "@canonical/react-ds-global";`
 *
 * @implements ds:global.component.chip
 */
const Chip = ({
  value,
  lead,
  icon,
  badge,
  severity,
  release,
  className,
  onDismiss,
  dismissProps,
  ...rest
}: ChipProps): React.ReactElement => {
  const text = lead ? `${lead}: ${value}` : value;

  const content = (
    <>
      {icon && (
        <span className="icon">
          <Icon icon={icon} />
        </span>
      )}
      {lead && (
        <>
          {/* the fragment is necessary because it renders a span and an empty space after the span */}
          <span className="lead">{`${lead}:`}</span>{" "}
        </>
      )}
      <span className="value">{value}</span>
      {badge && <span className="badge">{badge}</span>}
      {onDismiss && (
        // `type` and `aria-label` are defaults placed before the spread, so a
        // caller can override either through `dismissProps`; `onClick` comes
        // after it, so `onDismiss` stays the control's one handler.
        <button
          type="button"
          aria-label={`Dismiss ${text}`}
          {...dismissProps}
          onClick={onDismiss}
          className={["ds chip-dismiss", dismissProps?.className]
            .filter(Boolean)
            .join(" ")}
        >
          <Icon icon="close" />
        </button>
      )}
    </>
  );

  // An action chip renders a <button>: `rest` keeps every native prop, and
  // checking `onClick` narrows it to the button props TypeScript expects.
  if (rest.onClick) {
    return (
      // `type` and `title` are defaults placed before the spread, so a caller
      // can still override either through the native prop.
      <button
        type="button"
        title={text}
        {...rest}
        className={[componentCssClassName, severity, release, className]
          .filter(Boolean)
          .join(" ")}
      >
        {content}
      </button>
    );
  }

  return (
    <span
      title={text}
      {...rest}
      className={[componentCssClassName, severity, release, className]
        .filter(Boolean)
        .join(" ")}
    >
      {content}
    </span>
  );
};

export default Chip;
