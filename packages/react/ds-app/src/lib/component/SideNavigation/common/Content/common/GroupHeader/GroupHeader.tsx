import type React from "react";
import type { GroupHeaderProps } from "./types.js";

const componentCssClassName = "group-header";

/**
 * The group header role of SideNavigation.Content — the optional label
 * naming the category of a group's items. Purely presentational; rendered
 * by Group when its `label` is set, and styled by Content's stylesheet.
 */
const GroupHeader = ({
  children,
  className,
  ...props
}: GroupHeaderProps): React.ReactElement => (
  <span
    className={[componentCssClassName, className].filter(Boolean).join(" ")}
    // `title` — native tooltip fallback for a truncated header.
    // Only meaningful when the header is plain text
    // (the common case — Group always passes its string `label` here).
    title={typeof children === "string" ? children : undefined}
    {...props}
  >
    {children}
  </span>
);

export default GroupHeader;
