import type { ReactElement } from "react";
import { LinkByName } from "../../../../../byName/index.js";
import type { EntityViewsNavProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-entity-views-nav";

/** The views of a thing, each a link to its route, the one on show marked. */
export default function EntityViewsNav({
  name,
  views,
  uri,
  current,
  className,
  ...props
}: EntityViewsNavProps): ReactElement {
  return (
    <nav
      aria-label="Views"
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      <ul>
        {views.map(([key, view]) => {
          const to = `${name}:${key}`;

          return (
            <li key={key}>
              <LinkByName
                aria-current={to === current ? "page" : undefined}
                params={{ uri }}
                to={to}
              >
                {view.label}
              </LinkByName>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
