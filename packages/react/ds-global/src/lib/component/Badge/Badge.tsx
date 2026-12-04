import type React from "react";
import type { BadgeProps } from "./types.js";
import "./styles.css";
import useBadge from "./hooks/useBadge.js";

const componentCssClassName = "ds badge";

/**
 * description of the Badge component
 * @implements ds:global.component.badge
 */
const Badge = ({
  value,
  className,
  criticality,
  placement,
  humanizeOptions,
  pluralizeOptions,
  ...props
}: BadgeProps): React.ReactElement => {
  const { displayValue, title } = useBadge({
    value,
    humanizeOptions,
    pluralizeOptions,
  });

  const standalone = placement === "standalone";
  return (
    <span
      title={title}
      className={[
        componentCssClassName,
        criticality,
        standalone && "badge-standalone spacing-text-seat",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {standalone ? (
        <span className="badge-label">{displayValue}</span>
      ) : (
        displayValue
      )}
    </span>
  );
};

export default Badge;
