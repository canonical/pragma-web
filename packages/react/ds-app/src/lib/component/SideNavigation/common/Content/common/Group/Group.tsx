import type React from "react";
import { GroupHeader } from "../GroupHeader/index.js";
import type { GroupProps } from "./types.js";

const componentCssClassName = "group";

/**
 * The group role of SideNavigation.Content — a collection of navigation
 * entries with an optional group header. One of NavTree's direct content
 * entries. Every group but the first takes a divider (`divider`). Styled by
 * Content's stylesheet: a role, not a block of its own.
 */
const Group = ({
  label,
  // The divider is hidden for now (operator, 2026-11-28); restore the render below.
  divider: _divider = false,
  children,
  className,
  ...props
}: GroupProps): React.ReactElement => (
  <section
    className={[componentCssClassName, className].filter(Boolean).join(" ")}
    {...props}
  >
    {/* {divider && <hr className="divider" />} */}
    {label != null && <GroupHeader>{label}</GroupHeader>}
    <ul className="list">{children}</ul>
  </section>
);

export default Group;
