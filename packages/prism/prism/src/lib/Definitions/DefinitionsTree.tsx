import type { ReactElement } from "react";
import TermLink from "./TermLink.js";
import type { DefinitionsTreeProps, OntologyClassEntry } from "./types.js";

const componentCssClassName = "prism-definitions-tree";

/**
 * Every ontology the graph has loaded, each with its classes as a tree by
 * superclass and its properties after them, every term a link to its page.
 */
export default function DefinitionsTree({
  name,
  ontologies,
  term,
}: DefinitionsTreeProps): ReactElement {
  return (
    <nav aria-label="Terms" className={componentCssClassName}>
      {ontologies.map(({ prefix, label, classes, properties }) => {
        const known = new Set(classes.map(({ uri }) => uri));
        const childrenOf = new Map<string, OntologyClassEntry[]>();
        const roots: OntologyClassEntry[] = [];

        for (const entry of classes) {
          const parent = entry.superclass?.uri;

          if (
            parent !== undefined &&
            parent !== entry.uri &&
            known.has(parent)
          ) {
            childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), entry]);
          } else {
            roots.push(entry);
          }
        }

        // A class is drawn once: a cycle of superclasses ends where it began.
        const drawn = new Set<string>();
        const branch = (
          entries: readonly OntologyClassEntry[],
        ): ReactElement => (
          <ul>
            {entries
              .filter(({ uri }) => !drawn.has(uri) && drawn.add(uri))
              .map(({ uri, _meta }) => {
                const below = childrenOf.get(uri) ?? [];

                return (
                  <li key={uri}>
                    <TermLink
                      current={term === _meta.curie || term === uri}
                      name={name}
                      term={_meta.curie}
                    >
                      {_meta.title}
                    </TermLink>
                    {below.length > 0 ? branch(below) : null}
                  </li>
                );
              })}
          </ul>
        );

        return (
          <section aria-label={label ?? prefix} key={prefix}>
            <h2 className={`${componentCssClassName}-heading`}>
              {label ?? prefix}
            </h2>
            {classes.length > 0 ? branch(roots) : null}
            {properties.length > 0 ? (
              <details>
                <summary>Properties</summary>
                <ul>
                  {properties.map(({ uri, label: propertyLabel }) => (
                    <li key={uri}>
                      <TermLink current={term === uri} name={name} term={uri}>
                        {propertyLabel ?? uri}
                      </TermLink>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </section>
        );
      })}
    </nav>
  );
}
