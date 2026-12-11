import type { ReactElement } from "react";
import { LinkByName } from "../../../../../byName/index.js";
import type { EntityPagerProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-entity-pager";

/**
 * The links to the page before and the page after, by the graph's cursors:
 * plain links, so they page without scripts, and the server answers each.
 */
export default function EntityPager({
  name,
  label,
  previous,
  next,
  className,
  ...props
}: EntityPagerProps): ReactElement {
  return (
    <nav
      aria-label={`${label} pages`}
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <ul>
        {previous ? (
          <li>
            <LinkByName
              params={{}}
              rel="prev"
              search={{ before: previous }}
              to={name}
            >
              Previous page
            </LinkByName>
          </li>
        ) : null}
        {next ? (
          <li>
            <LinkByName
              params={{}}
              rel="next"
              search={{ after: next }}
              to={name}
            >
              Next page
            </LinkByName>
          </li>
        ) : null}
      </ul>
    </nav>
  );
}
