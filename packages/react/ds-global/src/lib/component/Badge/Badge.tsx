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
  humanizeOptions,
  pluralizeOptions,
  ...props
}: BadgeProps): React.ReactElement => {
  const { displayValue, title } = useBadge({
    value,
    humanizeOptions,
    pluralizeOptions,
  });

  const hasTextSeat = className?.split(/\s+/).includes("spacing-text-seat");
  return (
    <span
      title={title}
      className={[componentCssClassName, criticality, className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {hasTextSeat ? (
        <span className="badge-label">{displayValue}</span>
      ) : (
        displayValue
      )}
    </span>
  );
};

export default Badge;
