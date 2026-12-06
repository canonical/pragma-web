import type { ReactElement } from "react";
import type { EntitySection } from "./types.js";

const componentCssClassName = "prism-entity-sections";

/** A view drawn as sections: a list of them, then each under its heading. */
export default function EntitySections({
  uri,
  sections,
}: {
  readonly uri: string;
  readonly sections: readonly EntitySection[];
}): ReactElement {
  return (
    <div className={componentCssClassName}>
      {sections.length > 1 ? (
        <nav
          aria-label="Sections"
          className={`${componentCssClassName}-contents`}
        >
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
