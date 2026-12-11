import type { ReactElement } from "react";
import type { EntitySectionsProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-entity-sections";

/**
 * A view drawn as sections: a list of them when there are several, then each
 * under its heading. A section's id is the view author's, not generated,
 * since it is the anchor a link to the section names.
 */
export default function EntitySections({
  uri,
  sections,
  className,
  ...props
}: EntitySectionsProps): ReactElement {
  return (
    <div
      {...props}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {sections.length > 1 ? (
        <nav aria-label="Sections" className="contents">
          <ul>
            {sections.map(({ id, heading }) => (
              <li key={id}>
                <a href={`#${id}`}>{heading}</a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      {sections.map(({ id, heading, content: Content }) => (
        <section aria-labelledby={id} key={id}>
          <h2 id={id}>{heading}</h2>
          <Content uri={uri} />
        </section>
      ))}
    </div>
  );
}
