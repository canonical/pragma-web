import type React from "react";
import { Icon } from "../Icon/index.js";
import type { TagProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "ds tag";

/**
 * The tag component is a compact, non-interactive visual element used to
 * categorize content or indicate a status. Its primary role is metadata
 * visualization. While it has similar visual properties to the Chip, it is
 * purely informational and does not trigger actions or allow for removal.
 *
 * Use a Chip instead when the user can activate or dismiss the item.
 *
 * The full `lead: value` text is exposed as a native tooltip, so a truncated
 * value stays readable.
 *
 * `import { Tag } from "@canonical/react-ds-global";`
 *
 * @implements ds:global.component.tag
 */
const Tag = ({
  value,
  lead,
  icon,
  badge,
  severity,
  release,
  className,
  ...rest
}: TagProps): React.ReactElement => (
  // `title` is a default placed before the spread, so a caller can still
  // override it through the native prop.
  <span
    title={lead ? `${lead}: ${value}` : value}
    {...rest}
    className={[componentCssClassName, severity, release, className]
      .filter(Boolean)
      .join(" ")}
  >
    {icon && (
      <span className="icon">
        <Icon icon={icon} />
      </span>
    )}
    {lead && (
      // The space keeps the text readable as "lead: value" when copied.
      <>
        <span className="lead">{`${lead}:`}</span>{" "}
      </>
    )}
    <span className="value">{value}</span>
    {badge && <span className="badge">{badge}</span>}
  </span>
);

export default Tag;
