import type { ReactElement } from "react";
import { Chip } from "../Chip/index.js";
import { FactValue } from "../Fact/index.js";
import { Prose } from "../Prose/index.js";
import readParents from "./readParents.js";
import type { PageHeaderViewProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-page-header";

/**
 * The plain header of a thing's page: the thing's parents as chips, farthest
 * first, then its label as the page's heading, its category and location,
 * its version and status as a list of terms, and its description. A slot
 * the thing does not have takes no room.
 */
export default function PageHeaderView({
  uri,
  slots,
  home: _home,
  className,
  children,
  ...props
}: PageHeaderViewProps): ReactElement {
  const { label, category, location, version, status, description } = slots;
  const parents = readParents(uri, slots);

  return (
    <header
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      {parents.length > 0 ? (
        <nav
          aria-label="Parents"
          className={`${componentCssClassName}-parents`}
        >
          <ol>
            {parents.map((parent) => (
              <li key={parent.uri}>
                <Chip node={parent.node} />
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      <h1 className={`${componentCssClassName}-label`} dir="auto">
        {label}
      </h1>
      <p className={`${componentCssClassName}-kind`}>
        <span className={`${componentCssClassName}-category`}>{category}</span>
        {location ? (
          <>
            {" "}
            <span className={`${componentCssClassName}-location`}>
              <FactValue fact={location} />
            </span>
          </>
        ) : null}
      </p>
      {version || status ? (
        <dl className={`${componentCssClassName}-terms`}>
          {version ? (
            <div>
              <dt>Version</dt>
              <dd>
                <FactValue fact={version} />
              </dd>
            </div>
          ) : null}
          {status ? (
            <div>
              <dt>Status</dt>
              <dd>
                <FactValue fact={status} />
              </dd>
            </div>
          ) : null}
        </dl>
      ) : null}
      {description ? <Prose>{description}</Prose> : null}
      {children}
    </header>
  );
}
